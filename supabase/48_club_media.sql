-- 48_club_media.sql — Kulüp medyası: Hakkımızda fotosu, Anlar şeridi, Geçmiş Şampiyonlar
-- Adminler (is_dev ya da kulüp yöneticisi) foto yükler/siler; herkes okur.
-- Fotoğraflar data URL olarak saklanır (profil fotosu gibi; ayrı bucket gerekmez).

create table if not exists public.club_photos (
  id uuid primary key default gen_random_uuid(),
  club_id uuid not null references public.clubs(id) on delete cascade,
  kind text not null check (kind in ('about','moment','champion')),
  url text not null,
  caption text,
  sort int not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists club_photos_club_idx on public.club_photos(club_id, kind, sort, created_at);

alter table public.club_photos enable row level security;

drop policy if exists club_photos_read on public.club_photos;
create policy club_photos_read on public.club_photos for select using (true);
-- Yazma yalnızca aşağıdaki SECURITY DEFINER fonksiyonlarıyla (admin kontrollü).

-- ============ OKUMA ============
create or replace function public.club_media(p_club uuid)
returns table(id uuid, kind text, url text, caption text, sort int)
language sql stable security definer set search_path = public as $$
  select id, kind, url, caption, sort
  from club_photos where club_id = p_club
  order by kind, sort, created_at;
$$;
grant execute on function public.club_media(uuid) to anon, authenticated;

-- ============ EKLE ============
create or replace function public.club_add_photo(p_club uuid, p_kind text, p_url text, p_caption text default null)
returns uuid language plpgsql security definer set search_path = public as $$
declare v_id uuid;
begin
  perform _require_club_admin(p_club);
  if p_kind not in ('about','moment','champion') then raise exception 'Geçersiz tür.'; end if;
  if coalesce(length(p_url), 0) < 10 then raise exception 'Fotoğraf boş.'; end if;
  -- Hakkımızda tek foto: eskisini sil
  if p_kind = 'about' then delete from club_photos where club_id = p_club and kind = 'about'; end if;
  insert into club_photos(club_id, kind, url, caption, sort)
  values (
    p_club, p_kind, p_url, nullif(p_caption, ''),
    coalesce((select max(sort) + 1 from club_photos where club_id = p_club and kind = p_kind), 0)
  )
  returning id into v_id;
  return v_id;
end $$;
grant execute on function public.club_add_photo(uuid, text, text, text) to authenticated;

-- ============ SİL ============
create or replace function public.club_delete_photo(p_id uuid)
returns void language plpgsql security definer set search_path = public as $$
declare v_club uuid;
begin
  select club_id into v_club from club_photos where id = p_id;
  if v_club is null then return; end if;
  perform _require_club_admin(v_club);
  delete from club_photos where id = p_id;
end $$;
grant execute on function public.club_delete_photo(uuid) to authenticated;

-- ============ BAŞLIK GÜNCELLE (şampiyon vb.) ============
create or replace function public.club_update_photo(p_id uuid, p_caption text)
returns void language plpgsql security definer set search_path = public as $$
declare v_club uuid;
begin
  select club_id into v_club from club_photos where id = p_id;
  if v_club is null then return; end if;
  perform _require_club_admin(v_club);
  update club_photos set caption = nullif(p_caption, '') where id = p_id;
end $$;
grant execute on function public.club_update_photo(uuid, text) to authenticated;
