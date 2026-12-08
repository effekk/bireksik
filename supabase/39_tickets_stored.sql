-- 39_tickets_stored.sql
-- Çekiliş haklarını "güven puanı" gibi yap: profiles.tickets adlı TEK kutu.
-- - Geçerli maç oldukça otomatik +3 (oynayan) / +5 (açan, hafta içi en çok 2 maç) eklenir.
-- - Her maç bir kez işlenir (raffle_ticket_log ile), yani otomatik tekrar eklenmez.
-- - Table Editor'dan profiles.tickets'ı elle değiştirebilirsin; otomatik eklemeler
--   bu değeri sıfırlamaz, sadece üstüne ekler/çıkarır (tam güven puanı gibi).
-- ÖNCE 37_valid_matches_24h.sql çalışmış olmalı. Güvenle tekrar çalıştırılabilir.

-- 1) Duran hak kutusu
alter table public.profiles
  add column if not exists tickets int not null default 0;

-- 2) Otomatik verilen hakların kaydı (tekrar vermeyi önler, geri almayı sağlar)
create table if not exists public.raffle_ticket_log (
  match_id   uuid not null references public.matches (id) on delete cascade,
  user_id    uuid not null references public.profiles (id) on delete cascade,
  kind       text not null check (kind in ('player', 'host')),
  pts        int  not null,
  created_at timestamptz not null default now(),
  primary key (match_id, user_id, kind)
);
alter table public.raffle_ticket_log enable row level security;
revoke insert, update, delete on public.raffle_ticket_log from anon, authenticated;

-- 3) Maç kampanya tarihinde mi? (7–31 Aralık, Europe/Istanbul)
create or replace function public._in_campaign(p_starts timestamptz)
returns boolean language sql immutable as $$
  select (p_starts at time zone 'Europe/Istanbul')::date
         between date '2026-12-07' and date '2026-12-31';
$$;

-- 4) Geçerli bir maçın haklarını (delta olarak) işle — idempotent
create or replace function public.credit_match_tickets(p_match uuid)
returns void language plpgsql security definer set search_path = public as $$
declare m record; u uuid; host_week_count int;
begin
  select * into m from matches where id = p_match;
  if not found then return; end if;
  if not public._in_campaign(m.starts_at) then return; end if;
  if not exists (select 1 from valid_matches v where v.match_id = p_match) then return; end if;

  -- Oynayan her hesap (açan + katılanlar): +3, bir kez
  for u in
    select m.host
    union
    select j.user_id from joins j where j.match_id = p_match
  loop
    if not exists (select 1 from raffle_ticket_log l
                   where l.match_id = p_match and l.user_id = u and l.kind = 'player') then
      insert into raffle_ticket_log (match_id, user_id, kind, pts) values (p_match, u, 'player', 3);
      update profiles set tickets = tickets + 3 where id = u;
    end if;
  end loop;

  -- Açana +5 (açma puanı: aynı hafta en fazla 2 maç)
  if not exists (select 1 from raffle_ticket_log l
                 where l.match_id = p_match and l.user_id = m.host and l.kind = 'host') then
    select count(distinct l.match_id) into host_week_count
    from raffle_ticket_log l join matches mm on mm.id = l.match_id
    where l.user_id = m.host and l.kind = 'host'
      and date_trunc('week', (mm.starts_at at time zone 'Europe/Istanbul'))
        = date_trunc('week', (m.starts_at at time zone 'Europe/Istanbul'));
    if host_week_count < 2 then
      insert into raffle_ticket_log (match_id, user_id, kind, pts) values (p_match, m.host, 'host', 5);
      update profiles set tickets = tickets + 5 where id = m.host;
    end if;
  end if;
end $$;

-- 5) Onay gelince hakları işle (2. onay maçı geçerli yapınca otomatik tetiklenir)
create or replace function public.approve_match(p_match uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public._is_participant(p_match, auth.uid()) then
    raise exception 'Bu maçta oyuncu değilsin';
  end if;
  if exists (select 1 from match_photos mp where mp.match_id = p_match and mp.uploader = auth.uid()) then
    raise exception 'Fotoğrafı yükleyen kişi onaylayamaz';
  end if;
  insert into match_photo_approvals (match_id, voter)
  values (p_match, auth.uid())
  on conflict do nothing;
  perform public.credit_match_tickets(p_match);
end $$;
revoke all on function public.approve_match(uuid) from public, anon;
grant execute on function public.approve_match(uuid) to authenticated;

-- 6) Admin bir maçı şüpheli işaretleyince otomatik verilen hakları geri al;
--    işareti kaldırınca (hâlâ geçerliyse) yeniden ver.
create or replace function public.admin_flag_match(p_match uuid, p_flag boolean)
returns void language plpgsql security definer set search_path = public as $$
begin
  perform _require_admin();
  update matches set flagged = coalesce(p_flag, true) where id = p_match;
  if coalesce(p_flag, true) then
    update profiles p set tickets = tickets - l.pts
      from raffle_ticket_log l
      where l.match_id = p_match and l.user_id = p.id;
    delete from raffle_ticket_log where match_id = p_match;
  else
    perform public.credit_match_tickets(p_match);
  end if;
end $$;
grant execute on function public.admin_flag_match(uuid, boolean) to authenticated;

-- 7) Hak okuyan yerler artık profiles.tickets'ı kullanır
create or replace view public.raffle_tickets as
select p.id as user_id, p.name, p.tickets as tickets
from profiles p
where p.disqualified = false and p.tickets > 0;

create or replace function public.my_tickets()
returns int language sql stable security definer set search_path = public as $$
  select coalesce((select tickets from profiles where id = auth.uid()), 0);
$$;
grant execute on function public.my_tickets() to authenticated;

create or replace function public.leaderboard()
returns table (name text, tickets int)
language sql stable security definer set search_path = public as $$
  select coalesce(nullif(p.name, ''), 'Oyuncu') as name, p.tickets
  from profiles p
  where p.disqualified = false and p.tickets > 0
  order by p.tickets desc, p.name asc
  limit 10;
$$;
grant execute on function public.leaderboard() to anon, authenticated;

create or replace function public.admin_raffle_list()
returns table (user_id uuid, name text, tickets int)
language plpgsql stable security definer set search_path = public as $$
begin
  perform _require_admin();
  return query
    select p.id, coalesce(nullif(p.name, ''), 'Oyuncu'), p.tickets
    from profiles p
    where p.disqualified = false and p.tickets > 0
    order by p.tickets desc, p.name asc;
end $$;
grant execute on function public.admin_raffle_list() to authenticated;

-- 8) Şu ana kadar geçerli olmuş kampanya maçlarını bir kez işle (geri doldurma)
do $$
declare r record;
begin
  for r in select match_id from valid_matches loop
    perform public.credit_match_tickets(r.match_id);
  end loop;
end $$;
