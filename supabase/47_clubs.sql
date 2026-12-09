-- 47_clubs.sql
-- Kulüp sayfaları: kulüp bilgisi + üyeler + kulübe bağlı turnuvalar.
-- Kulüp yöneticileri: bilgi düzenler, üye ekler/çıkarır, turnuva açar/kapatır.
-- Tüm erişim SECURITY DEFINER RPC'lerle; tablolar RLS kapalı. Güvenle tekrar çalıştırılabilir.

-- ============ TABLOLAR ============
create table if not exists public.clubs (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  name text not null,
  tagline text,
  about text,
  logo_url text,
  phone text,
  email text,
  instagram text,
  address text,
  maps_url text,
  accent text,
  created_at timestamptz not null default now()
);

create table if not exists public.club_members (
  club_id uuid not null references public.clubs (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  role text not null default 'member' check (role in ('member', 'admin')),
  created_at timestamptz not null default now(),
  primary key (club_id, user_id)
);

alter table public.tournaments add column if not exists club_id uuid references public.clubs (id) on delete set null;

alter table public.clubs enable row level security;
alter table public.club_members enable row level security;
revoke insert, update, delete on public.clubs, public.club_members from anon, authenticated;

-- ============ YETKİ ============
create or replace function public._is_club_admin(p_club uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select coalesce(exists(select 1 from profiles where id = auth.uid() and is_dev), false)
      or coalesce(exists(select 1 from club_members where club_id = p_club and user_id = auth.uid() and role = 'admin'), false);
$$;
create or replace function public._require_club_admin(p_club uuid)
returns void language plpgsql stable security definer set search_path = public as $$
begin if not _is_club_admin(p_club) then raise exception 'Bu kulüpte yetkin yok.'; end if; end $$;

-- Kulüp yöneticisi, kulübünün turnuvalarını da yönetebilsin
create or replace function public._is_tourn_admin(p_tid uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select coalesce(exists(select 1 from profiles where id = auth.uid() and is_dev), false)
      or coalesce(exists(select 1 from tournament_admins where tournament_id = p_tid and user_id = auth.uid()), false)
      or coalesce(exists(
           select 1 from tournaments t join club_members cm on cm.club_id = t.club_id
           where t.id = p_tid and cm.user_id = auth.uid() and cm.role = 'admin'), false);
$$;

-- ============ OKUMA ============
create or replace function public.clubs_list()
returns table (id uuid, slug text, name text, tagline text, logo_url text)
language sql stable security definer set search_path = public as $$
  select id, slug, name, tagline, logo_url from clubs order by created_at;
$$;
grant execute on function public.clubs_list() to anon, authenticated;

create or replace function public.club_by_slug(p_slug text)
returns table (id uuid, slug text, name text, tagline text, about text, logo_url text,
               phone text, email text, instagram text, address text, maps_url text,
               members int, is_admin boolean, is_member boolean)
language sql stable security definer set search_path = public as $$
  select c.id, c.slug, c.name, c.tagline, c.about, c.logo_url, c.phone, c.email, c.instagram,
    c.address, c.maps_url,
    (select count(*) from club_members m where m.club_id = c.id)::int,
    _is_club_admin(c.id),
    coalesce(exists(select 1 from club_members m where m.club_id = c.id and m.user_id = auth.uid()), false)
  from clubs c where c.slug = p_slug;
$$;
grant execute on function public.club_by_slug(text) to anon, authenticated;

create or replace function public.club_members_list(p_club uuid)
returns table (user_id uuid, name text, instagram text, photo_url text, role text, mine boolean)
language sql stable security definer set search_path = public as $$
  select m.user_id, coalesce(nullif(p.name,''),'Oyuncu'), p.instagram, p.photo_url, m.role,
    (m.user_id = auth.uid())
  from club_members m join profiles p on p.id = m.user_id
  where m.club_id = p_club
  order by (m.role = 'admin') desc, p.name;
$$;
grant execute on function public.club_members_list(uuid) to anon, authenticated;

create or replace function public.club_tournaments(p_club uuid)
returns table (id uuid, slug text, title text, status text, teams int, size int)
language sql stable security definer set search_path = public as $$
  select t.id, t.slug, t.title, t.status,
    (select count(*) from tournament_teams tt where tt.tournament_id = t.id)::int, t.size
  from tournaments t where t.club_id = p_club order by t.created_at desc;
$$;
grant execute on function public.club_tournaments(uuid) to anon, authenticated;

-- ============ ÜYELİK ============
create or replace function public.join_club(p_club uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'Giriş yapmalısın.'; end if;
  insert into club_members (club_id, user_id, role) values (p_club, auth.uid(), 'member')
  on conflict do nothing;
end $$;
grant execute on function public.join_club(uuid) to authenticated;

create or replace function public.leave_club(p_club uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  delete from club_members where club_id = p_club and user_id = auth.uid() and role <> 'admin';
end $$;
grant execute on function public.leave_club(uuid) to authenticated;

create or replace function public.club_add_member(p_club uuid, p_user uuid, p_role text default 'member')
returns void language plpgsql security definer set search_path = public as $$
begin
  perform _require_club_admin(p_club);
  insert into club_members (club_id, user_id, role)
  values (p_club, p_user, case when p_role = 'admin' then 'admin' else 'member' end)
  on conflict (club_id, user_id) do update set role = excluded.role;
end $$;
grant execute on function public.club_add_member(uuid, uuid, text) to authenticated;

create or replace function public.club_remove_member(p_club uuid, p_user uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  perform _require_club_admin(p_club);
  delete from club_members where club_id = p_club and user_id = p_user;
end $$;
grant execute on function public.club_remove_member(uuid, uuid) to authenticated;

create or replace function public.club_set_role(p_club uuid, p_user uuid, p_role text)
returns void language plpgsql security definer set search_path = public as $$
begin
  perform _require_club_admin(p_club);
  update club_members set role = case when p_role = 'admin' then 'admin' else 'member' end
  where club_id = p_club and user_id = p_user;
end $$;
grant execute on function public.club_set_role(uuid, uuid, text) to authenticated;

-- ============ KULÜP BİLGİSİ ============
create or replace function public.club_update_info(
  p_club uuid, p_name text, p_tagline text, p_about text,
  p_phone text, p_email text, p_instagram text, p_address text, p_maps_url text
) returns void language plpgsql security definer set search_path = public as $$
begin
  perform _require_club_admin(p_club);
  update clubs set
    name = coalesce(nullif(trim(p_name), ''), name),
    tagline = coalesce(p_tagline, tagline),
    about = coalesce(p_about, about),
    phone = coalesce(p_phone, phone),
    email = coalesce(p_email, email),
    instagram = coalesce(p_instagram, instagram),
    address = coalesce(p_address, address),
    maps_url = coalesce(p_maps_url, maps_url)
  where id = p_club;
end $$;
grant execute on function public.club_update_info(uuid, text, text, text, text, text, text, text, text) to authenticated;

-- ============ TURNUVA AÇ/KAPAT ============
create or replace function public.create_tournament(p_club uuid, p_title text, p_size int default 16)
returns uuid language plpgsql security definer set search_path = public as $$
declare newid uuid; s text;
begin
  perform _require_club_admin(p_club);
  if length(trim(coalesce(p_title, ''))) < 2 then raise exception 'Turnuva adı çok kısa.'; end if;
  s := lower(regexp_replace(trim(p_title), '[^a-zA-Z0-9]+', '-', 'g')) || '-' || substr(md5(random()::text), 1, 4);
  insert into tournaments (slug, club, club_id, title, size, status)
  values (s, (select name from clubs where id = p_club), p_club, trim(p_title),
          greatest(coalesce(p_size, 16), 2), 'registration')
  returning id into newid;
  return newid;
end $$;
grant execute on function public.create_tournament(uuid, text, int) to authenticated;

create or replace function public.set_tournament_status(p_tid uuid, p_status text)
returns void language plpgsql security definer set search_path = public as $$
begin
  perform _require_tourn_admin(p_tid);
  if p_status not in ('registration', 'bracket', 'done') then raise exception 'Geçersiz durum.'; end if;
  update tournaments set status = p_status where id = p_tid;
end $$;
grant execute on function public.set_tournament_status(uuid, text) to authenticated;

create or replace function public.delete_tournament(p_tid uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  perform _require_tourn_admin(p_tid);
  delete from tournaments where id = p_tid;
end $$;
grant execute on function public.delete_tournament(uuid) to authenticated;

-- ============ IUE KULÜBÜ (tohum) ============
insert into public.clubs (slug, name, tagline, about, logo_url, instagram, accent)
values ('iue-padel', 'IUE Padel Club', 'İzmir Ekonomi Üniversitesi',
  'İzmir Ekonomi Üniversitesi Padel Kulübü. Turnuvalar düzenliyor, yeni oyuncular buluşturuyoruz.',
  '/iue-padel.webp', 'iue.padel', '#d96a2e')
on conflict (slug) do nothing;

-- mevcut turnuvayı kulübe bağla
update public.tournaments t set club_id = c.id
from public.clubs c where c.slug = 'iue-padel' and t.slug = 'kis-padel-2026' and t.club_id is null;
