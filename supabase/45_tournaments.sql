-- 45_tournaments.sql
-- Kulüp turnuvaları: takım kaydı (iki üye), tek eleme fikstür (bracket), kulüp admin yetkisi.
-- Tüm yazma/okuma SECURITY DEFINER RPC'lerle; tablolar RLS ile kapalı.
-- Güvenle tekrar çalıştırılabilir.

-- ============ TABLOLAR ============
create table if not exists public.tournaments (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  club text not null default 'Padel Kulübü',
  title text not null,
  sport text not null default 'padel',
  size int not null default 16,
  status text not null default 'registration' check (status in ('registration', 'bracket', 'done')),
  created_at timestamptz not null default now()
);

create table if not exists public.tournament_admins (
  tournament_id uuid not null references public.tournaments (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  primary key (tournament_id, user_id)
);

create table if not exists public.tournament_teams (
  id uuid primary key default gen_random_uuid(),
  tournament_id uuid not null references public.tournaments (id) on delete cascade,
  name text not null,
  captain uuid not null references public.profiles (id) on delete cascade,
  partner uuid not null references public.profiles (id) on delete cascade,
  seed int,
  created_at timestamptz not null default now(),
  unique (tournament_id, name)
);
create unique index if not exists tt_captain_uq on public.tournament_teams (tournament_id, captain);
create unique index if not exists tt_partner_uq on public.tournament_teams (tournament_id, partner);

create table if not exists public.tournament_matches (
  id uuid primary key default gen_random_uuid(),
  tournament_id uuid not null references public.tournaments (id) on delete cascade,
  round int not null,
  slot int not null,
  team_a uuid references public.tournament_teams (id) on delete set null,
  team_b uuid references public.tournament_teams (id) on delete set null,
  winner uuid references public.tournament_teams (id) on delete set null,
  score text,
  next_match uuid references public.tournament_matches (id) on delete set null,
  next_slot int,
  created_at timestamptz not null default now(),
  unique (tournament_id, round, slot)
);

alter table public.tournaments        enable row level security;
alter table public.tournament_admins  enable row level security;
alter table public.tournament_teams   enable row level security;
alter table public.tournament_matches enable row level security;
revoke insert, update, delete on public.tournaments, public.tournament_admins,
  public.tournament_teams, public.tournament_matches from anon, authenticated;

-- ============ YETKİ ============
create or replace function public._is_tourn_admin(p_tid uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select coalesce(exists(select 1 from profiles where id = auth.uid() and is_dev), false)
      or coalesce(exists(select 1 from tournament_admins where tournament_id = p_tid and user_id = auth.uid()), false);
$$;
create or replace function public._require_tourn_admin(p_tid uuid)
returns void language plpgsql stable security definer set search_path = public as $$
begin if not _is_tourn_admin(p_tid) then raise exception 'Bu turnuvada yetkin yok.'; end if; end $$;

-- is_dev: kulüp yöneticisi ekle/çıkar
create or replace function public.admin_add_tournament_admin(p_tid uuid, p_user uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  perform _require_admin();
  insert into tournament_admins (tournament_id, user_id) values (p_tid, p_user) on conflict do nothing;
end $$;
grant execute on function public.admin_add_tournament_admin(uuid, uuid) to authenticated;

-- ============ OKUMA ============
create or replace function public.tournaments_list()
returns table (id uuid, slug text, club text, title text, status text, teams int, size int)
language sql stable security definer set search_path = public as $$
  select t.id, t.slug, t.club, t.title, t.status,
    (select count(*) from tournament_teams tt where tt.tournament_id = t.id)::int, t.size
  from tournaments t order by t.created_at desc;
$$;
grant execute on function public.tournaments_list() to anon, authenticated;

create or replace function public.tournament_by_slug(p_slug text)
returns table (id uuid, slug text, club text, title text, sport text, size int, status text, teams int, is_admin boolean)
language sql stable security definer set search_path = public as $$
  select t.id, t.slug, t.club, t.title, t.sport, t.size, t.status,
    (select count(*) from tournament_teams tt where tt.tournament_id = t.id)::int,
    _is_tourn_admin(t.id)
  from tournaments t where t.slug = p_slug;
$$;
grant execute on function public.tournament_by_slug(text) to anon, authenticated;

create or replace function public.tournament_teams_list(p_tid uuid)
returns table (id uuid, name text, captain_name text, partner_name text, seed int, mine boolean)
language sql stable security definer set search_path = public as $$
  select tt.id, tt.name,
    coalesce(nullif(c.name,''),'Oyuncu'), coalesce(nullif(p.name,''),'Oyuncu'), tt.seed,
    (tt.captain = auth.uid() or tt.partner = auth.uid())
  from tournament_teams tt
  left join profiles c on c.id = tt.captain
  left join profiles p on p.id = tt.partner
  where tt.tournament_id = p_tid
  order by tt.created_at;
$$;
grant execute on function public.tournament_teams_list(uuid) to anon, authenticated;

create or replace function public.tournament_bracket(p_tid uuid)
returns table (id uuid, round int, slot int, team_a uuid, team_a_name text,
               team_b uuid, team_b_name text, winner uuid, score text)
language sql stable security definer set search_path = public as $$
  select m.id, m.round, m.slot, m.team_a, ta.name, m.team_b, tb.name, m.winner, m.score
  from tournament_matches m
  left join tournament_teams ta on ta.id = m.team_a
  left join tournament_teams tb on tb.id = m.team_b
  where m.tournament_id = p_tid
  order by m.round, m.slot;
$$;
grant execute on function public.tournament_bracket(uuid) to anon, authenticated;

-- ============ KAYIT ============
create or replace function public.register_team(p_tid uuid, p_name text, p_partner uuid)
returns uuid language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); st text; sz int; cnt int; newid uuid;
begin
  if me is null then raise exception 'Giriş yapmalısın.'; end if;
  select status, size into st, sz from tournaments where id = p_tid;
  if st is null then raise exception 'Turnuva bulunamadı.'; end if;
  if st <> 'registration' then raise exception 'Kayıtlar kapandı.'; end if;
  if p_partner is null or p_partner = me then raise exception 'Geçerli bir takım arkadaşı seç.'; end if;
  if not exists (select 1 from profiles where id = p_partner and onboarded) then
    raise exception 'Takım arkadaşın BirEksik üyesi olmalı.'; end if;
  if length(trim(coalesce(p_name, ''))) < 2 then raise exception 'Takım adı çok kısa.'; end if;
  select count(*) into cnt from tournament_teams where tournament_id = p_tid;
  if cnt >= sz then raise exception 'Kontenjan dolu (% takım).', sz; end if;
  if exists (select 1 from tournament_teams
             where tournament_id = p_tid and (captain in (me, p_partner) or partner in (me, p_partner))) then
    raise exception 'Sen veya takım arkadaşın zaten bir takımdasınız.'; end if;
  if exists (select 1 from tournament_teams where tournament_id = p_tid and lower(name) = lower(trim(p_name))) then
    raise exception 'Bu takım adı alınmış.'; end if;
  insert into tournament_teams (tournament_id, name, captain, partner)
  values (p_tid, trim(p_name), me, p_partner) returning id into newid;
  return newid;
end $$;
grant execute on function public.register_team(uuid, text, uuid) to authenticated;

create or replace function public.withdraw_team(p_tid uuid)
returns void language plpgsql security definer set search_path = public as $$
declare st text;
begin
  select status into st from tournaments where id = p_tid;
  if st <> 'registration' then raise exception 'Fikstür oluşturulduktan sonra takım silinemez.'; end if;
  delete from tournament_teams
  where tournament_id = p_tid and (captain = auth.uid() or partner = auth.uid());
end $$;
grant execute on function public.withdraw_team(uuid) to authenticated;

-- ============ FİKSTÜR (TEK ELEME) ============
create or replace function public._advance_byes(p_tid uuid)
returns void language plpgsql security definer set search_path = public as $$
declare m record;
begin
  for m in select * from tournament_matches
           where tournament_id = p_tid and round = 1 and winner is null
             and ((team_a is null) <> (team_b is null)) loop
    update tournament_matches set winner = coalesce(m.team_a, m.team_b) where id = m.id;
    if m.next_match is not null then
      if m.next_slot = 0 then update tournament_matches set team_a = coalesce(m.team_a, m.team_b) where id = m.next_match;
      else update tournament_matches set team_b = coalesce(m.team_a, m.team_b) where id = m.next_match; end if;
    end if;
  end loop;
end $$;

create or replace function public.generate_bracket(p_tid uuid)
returns void language plpgsql security definer set search_path = public as $$
declare sz int; rounds int; r int; nm int; i int; ids uuid[]; tcount int;
begin
  perform _require_tourn_admin(p_tid);
  select size into sz from tournaments where id = p_tid;
  if sz is null then raise exception 'Turnuva bulunamadı.'; end if;
  if sz < 2 then raise exception 'Takım sayısı yetersiz.'; end if;
  delete from tournament_matches where tournament_id = p_tid;
  rounds := ceil(ln(sz) / ln(2))::int;
  for r in 1..rounds loop
    nm := (sz / (2 ^ r))::int;
    for i in 0..nm - 1 loop
      insert into tournament_matches (tournament_id, round, slot) values (p_tid, r, i);
    end loop;
  end loop;
  update tournament_matches c
    set next_match = p.id, next_slot = (c.slot % 2)
  from tournament_matches p
  where c.tournament_id = p_tid and p.tournament_id = p_tid
    and p.round = c.round + 1 and p.slot = (c.slot / 2);
  select array_agg(id order by random()) into ids from tournament_teams where tournament_id = p_tid;
  tcount := coalesce(array_length(ids, 1), 0);
  for i in 0..tcount - 1 loop
    if i % 2 = 0 then
      update tournament_matches set team_a = ids[i + 1] where tournament_id = p_tid and round = 1 and slot = i / 2;
    else
      update tournament_matches set team_b = ids[i + 1] where tournament_id = p_tid and round = 1 and slot = i / 2;
    end if;
  end loop;
  perform _advance_byes(p_tid);
  -- sıra numarası (seed) yaz
  update tournament_teams tt set seed = sub.rn
  from (select unnest(ids) id, generate_series(1, tcount) rn) sub
  where tt.id = sub.id;
  update tournaments set status = 'bracket' where id = p_tid;
end $$;
grant execute on function public.generate_bracket(uuid) to authenticated;

create or replace function public.set_match_result(p_match uuid, p_winner uuid, p_score text)
returns void language plpgsql security definer set search_path = public as $$
declare m tournament_matches%rowtype;
begin
  select * into m from tournament_matches where id = p_match;
  if not found then raise exception 'Maç bulunamadı.'; end if;
  perform _require_tourn_admin(m.tournament_id);
  if p_winner is not null and p_winner is distinct from m.team_a and p_winner is distinct from m.team_b then
    raise exception 'Kazanan bu maçta değil.'; end if;
  update tournament_matches set winner = p_winner, score = p_score where id = p_match;
  if m.next_match is not null then
    if m.next_slot = 0 then update tournament_matches set team_a = p_winner where id = m.next_match;
    else update tournament_matches set team_b = p_winner where id = m.next_match; end if;
  elsif p_winner is not null then
    update tournaments set status = 'done' where id = m.tournament_id;
  end if;
end $$;
grant execute on function public.set_match_result(uuid, uuid, text) to authenticated;

-- ============ İLK TURNUVA (tohum) ============
insert into public.tournaments (slug, club, title, size, status)
values ('kis-padel-2026', 'Padel Kulübü', 'Kış Padel Turnuvası', 16, 'registration')
on conflict (slug) do nothing;
