-- 27_campaign_points.sql
-- Aralık Raket Çekilişi — geçerlilik, puan, liderlik ve çekiliş mantığı.
-- Tüm hesaplama sunucuda; istemciye güvenilmez. 26_campaign_core.sql'den sonra çalıştır.
-- Güvenle tekrar tekrar çalıştırılabilir.

-- Kampanya penceresi (Europe/Istanbul)
--   başlangıç 2026-12-07, bitiş 2026-12-31 (dahil)

-- ============================================================
-- 1) Maçtaki ayrı hesap sayısı (açan + katılanlar)
-- ============================================================
create or replace view public.match_account_count as
select m.id as match_id,
  (select count(distinct u) from (
     select m.host as u
     union
     select j.user_id from joins j where j.match_id = m.id
   ) s) as accounts
from matches m;

-- ============================================================
-- 2) Geçerli maçlar
--    status açık (iptal değil) + bitmiş + flagsiz + >=3 hesap
--    + süresinde yüklenmiş foto + yükleyen hariç >=2 onay
-- ============================================================
create or replace view public.valid_matches as
select m.id as match_id, m.host, m.starts_at
from matches m
join match_photos p on p.match_id = m.id
join match_account_count c on c.match_id = m.id
where m.status = 'open'
  and m.flagged = false
  and now() > m.starts_at
  and c.accounts >= 3
  and p.created_at <= m.starts_at + interval '12 hours'
  and (select count(*) from match_photo_approvals a
         where a.match_id = m.id and a.voter <> p.uploader) >= 2;

-- ============================================================
-- 3) Kampanya puanları (7–31 Aralık)
--    oynayan her hesap 3; açan 5 (açma puanı kişi/hafta en çok 2 maç)
-- ============================================================
create or replace view public.campaign_points as
with v as (
  select vm.match_id, vm.host, vm.starts_at,
    date_trunc('week', (vm.starts_at at time zone 'Europe/Istanbul')) as wk
  from valid_matches vm
  where (vm.starts_at at time zone 'Europe/Istanbul')::date
        between date '2026-12-07' and date '2026-12-31'
),
players as (
  select s.u as user_id, v.match_id, 3 as pts, 'player'::text as kind
  from v
  cross join lateral (
    select v.host as u
    union
    select j.user_id from joins j where j.match_id = v.match_id
  ) s
),
hosts_ranked as (
  select v.host as user_id, v.match_id, v.starts_at,
    row_number() over (partition by v.host, v.wk order by v.starts_at) as rn
  from v
),
hosts as (
  select user_id, match_id, 5 as pts, 'host'::text as kind
  from hosts_ranked
  where rn <= 2            -- açma puanı haftada en fazla 2 maç
)
select user_id, match_id, pts, kind from players
union all
select user_id, match_id, pts, kind from hosts;

-- ============================================================
-- 4) Çekiliş hakları (diskalifiyeler hariç)
-- ============================================================
create or replace view public.raffle_tickets as
select p.id as user_id, p.name,
       coalesce(sum(cp.pts), 0)::int as tickets
from profiles p
left join campaign_points cp on cp.user_id = p.id
where p.disqualified = false
group by p.id, p.name
having coalesce(sum(cp.pts), 0) > 0;

-- ============================================================
-- 5) Kullanıcıya açık RPC'ler
-- ============================================================
-- Kendi hak sayım
create or replace function public.my_tickets()
returns int language sql stable security definer set search_path = public as $$
  select coalesce((select tickets from raffle_tickets where user_id = auth.uid()), 0);
$$;
grant execute on function public.my_tickets() to authenticated;

-- Kendi puan kırılımım (hangi maçtan kaç puan)
create or replace function public.my_points()
returns table (match_id uuid, place text, starts_at timestamptz, pts int, kind text)
language sql stable security definer set search_path = public as $$
  select cp.match_id, m.place, m.starts_at, cp.pts, cp.kind
  from campaign_points cp
  join matches m on m.id = cp.match_id
  where cp.user_id = auth.uid()
  order by m.starts_at desc;
$$;
grant execute on function public.my_points() to authenticated;

-- Liderlik tablosu: ilk 10 (isim + hak; e-posta YOK)
create or replace function public.leaderboard()
returns table (name text, tickets int)
language sql stable security definer set search_path = public as $$
  select coalesce(nullif(name, ''), 'Oyuncu') as name, tickets
  from raffle_tickets
  order by tickets desc, name asc
  limit 10;
$$;
grant execute on function public.leaderboard() to anon, authenticated;

-- ============================================================
-- 6) Admin RPC'leri (yalnızca is_dev)
-- ============================================================
create or replace function public._require_admin()
returns void language plpgsql stable security definer set search_path = public as $$
begin
  if not exists (select 1 from profiles where id = auth.uid() and is_dev = true) then
    raise exception 'Yetkisiz';
  end if;
end $$;

-- Admin: tüm katılımcılar + hak sayıları (çekiliş ekranı)
create or replace function public.admin_raffle_list()
returns table (user_id uuid, name text, tickets int)
language plpgsql stable security definer set search_path = public as $$
begin
  perform _require_admin();
  return query select rt.user_id, coalesce(nullif(rt.name,''),'Oyuncu'), rt.tickets
               from raffle_tickets rt order by rt.tickets desc, rt.name asc;
end $$;
grant execute on function public.admin_raffle_list() to authenticated;

-- Admin: şüpheli maç işaretle / kaldır (puanları otomatik düşer)
create or replace function public.admin_flag_match(p_match uuid, p_flag boolean)
returns void language plpgsql security definer set search_path = public as $$
begin
  perform _require_admin();
  update matches set flagged = coalesce(p_flag, true) where id = p_match;
end $$;
grant execute on function public.admin_flag_match(uuid, boolean) to authenticated;

-- Admin: hesabı çekilişten diskalifiye et / geri al
create or replace function public.admin_disqualify(p_user uuid, p_flag boolean)
returns void language plpgsql security definer set search_path = public as $$
begin
  perform _require_admin();
  update profiles set disqualified = coalesce(p_flag, true) where id = p_user;
end $$;
grant execute on function public.admin_disqualify(uuid, boolean) to authenticated;

-- Admin: durum (çekiliş yapıldı mı?)
create or replace function public.admin_raffle_status()
returns table (drawn_at timestamptz, winner text, backup1 text, backup2 text)
language plpgsql stable security definer set search_path = public as $$
begin
  perform _require_admin();
  return query
    select d.drawn_at,
           (select name from profiles where id = d.winner),
           (select name from profiles where id = d.backup1),
           (select name from profiles where id = d.backup2)
    from raffle_draws d order by d.drawn_at desc limit 1;
end $$;
grant execute on function public.admin_raffle_status() to authenticated;

-- Admin: AĞIRLIKLI çekiliş. 1 asil + 2 yedek. Bir kez çekilir, tekrar reddedilir.
-- Ağırlıklı örnekleme (yerine koymadan): key = random()^(1/tickets), en yüksek 3.
create or replace function public.admin_run_raffle()
returns table (role text, name text, tickets int)
language plpgsql security definer set search_path = public as $$
declare ids uuid[]; snap jsonb;
begin
  perform _require_admin();
  if exists (select 1 from raffle_draws) then
    raise exception 'Çekiliş zaten yapıldı';
  end if;
  if not exists (select 1 from raffle_tickets) then
    raise exception 'Katılımcı yok';
  end if;

  snap := (select coalesce(jsonb_agg(jsonb_build_object('user_id',user_id,'name',name,'tickets',tickets)
                  order by tickets desc), '[]'::jsonb) from raffle_tickets);

  select array_agg(user_id) into ids from (
    select user_id from raffle_tickets
    order by power(random(), 1.0 / greatest(tickets,1)) desc
    limit 3
  ) s;

  insert into raffle_draws (snapshot, winner, backup1, backup2, drawn_by)
  values (snap, ids[1], ids[2], ids[3], auth.uid());

  return query
    select r.role, coalesce(nullif(p.name,''),'Oyuncu'), rt.tickets
    from (values ('asil', ids[1], 1), ('yedek1', ids[2], 2), ('yedek2', ids[3], 3)) r(role, uid, ord)
    left join profiles p on p.id = r.uid
    left join raffle_tickets rt on rt.user_id = r.uid
    where r.uid is not null
    order by r.ord;
end $$;
grant execute on function public.admin_run_raffle() to authenticated;
