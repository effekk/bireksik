-- 26_campaign_core.sql
-- Aralık Raket Çekilişi — çekirdek: tablolar, kolonlar, Storage, izinler, yardımcılar.
-- Güvenle tekrar tekrar çalıştırılabilir.

-- ============================================================
-- 1) Mevcut tablolara kolonlar
-- ============================================================
alter table public.matches  add column if not exists flagged      boolean not null default false;
alter table public.profiles add column if not exists disqualified boolean not null default false;

-- ============================================================
-- 2) Maç fotoğrafı (maç başına 1)
-- ============================================================
create table if not exists public.match_photos (
  match_id   uuid primary key references public.matches (id) on delete cascade,
  uploader   uuid not null references public.profiles (id) on delete cascade,
  path       text not null,
  hash       text not null unique,                 -- aynı dosya başka maçta kullanılamaz
  ig_consent boolean not null default false,       -- Instagram'da paylaşılabilir (opsiyonel, KVKK)
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.match_photos enable row level security;
drop policy if exists mp_read on public.match_photos;
create policy mp_read on public.match_photos for select using (true);
-- yazma yalnızca RPC üzerinden (aşağıda) olacağı için tabloya doğrudan insert/update açmıyoruz

-- ============================================================
-- 3) "Bu maç oynandı" onayı
-- ============================================================
create table if not exists public.match_photo_approvals (
  match_id   uuid not null references public.matches (id) on delete cascade,
  voter      uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (match_id, voter)
);
alter table public.match_photo_approvals enable row level security;
drop policy if exists mpa_read on public.match_photo_approvals;
create policy mpa_read on public.match_photo_approvals for select using (true);

-- ============================================================
-- 4) Çekiliş kaydı
-- ============================================================
create table if not exists public.raffle_draws (
  id         uuid primary key default gen_random_uuid(),
  drawn_at   timestamptz not null default now(),
  snapshot   jsonb not null,            -- çekiliş anındaki katılımcı + hak listesi
  winner     uuid references public.profiles (id),
  backup1    uuid references public.profiles (id),
  backup2    uuid references public.profiles (id),
  drawn_by   uuid references public.profiles (id)
);
alter table public.raffle_draws enable row level security;
drop policy if exists rd_read on public.raffle_draws;
create policy rd_read on public.raffle_draws for select using (true);

-- ============================================================
-- 5) Yardımcılar
-- ============================================================
-- Maçta oyuncu mu? (açan veya katılan)
create or replace function public._is_participant(p_match uuid, p_uid uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from matches m where m.id = p_match and m.host = p_uid)
      or exists (select 1 from joins j where j.match_id = p_match and j.user_id = p_uid);
$$;

-- Fotoğraf yükleme penceresi açık mı? (maç başladıktan sonra 12 saat)
create or replace function public._photo_window_open(p_match uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from matches m
    where m.id = p_match
      and now() >= m.starts_at
      and now() <= m.starts_at + interval '12 hours'
  );
$$;

-- ============================================================
-- 6) Storage bucket + izinleri (match-photos)
-- ============================================================
insert into storage.buckets (id, name, public)
values ('match-photos', 'match-photos', true)
on conflict (id) do update set public = true;

-- Herkes görseli okuyabilir
drop policy if exists mphoto_read on storage.objects;
create policy mphoto_read on storage.objects for select
  using (bucket_id = 'match-photos');

-- Yalnızca o maçın oyuncusu, pencere açıkken yükleyebilir/değiştirebilir
-- (dosya yolu: <match_id>/<hash>.jpg → ilk klasör = match_id)
drop policy if exists mphoto_write on storage.objects;
create policy mphoto_write on storage.objects for insert to authenticated
  with check (
    bucket_id = 'match-photos'
    and public._is_participant(((storage.foldername(name))[1])::uuid, auth.uid())
    and public._photo_window_open(((storage.foldername(name))[1])::uuid)
  );
drop policy if exists mphoto_update on storage.objects;
create policy mphoto_update on storage.objects for update to authenticated
  using (
    bucket_id = 'match-photos'
    and public._is_participant(((storage.foldername(name))[1])::uuid, auth.uid())
    and public._photo_window_open(((storage.foldername(name))[1])::uuid)
  );

-- ============================================================
-- 7) Fotoğraf kaydı RPC (hash + pencere + oyuncu kontrolü sunucuda)
-- ============================================================
-- Client: önce görseli storage'a <match_id>/<hash>.jpg olarak yükler, sonra bunu çağırır.
create or replace function public.claim_match_photo(
  p_match uuid, p_hash text, p_path text, p_consent boolean
) returns void language plpgsql security definer set search_path = public as $$
begin
  if not public._is_participant(p_match, auth.uid()) then
    raise exception 'Bu maçta oyuncu değilsin';
  end if;
  if not public._photo_window_open(p_match) then
    raise exception 'Fotoğraf yükleme süresi dolmuş (maç + 12 saat)';
  end if;
  -- aynı hash başka bir maçta var mı?
  if exists (select 1 from match_photos mp where mp.hash = p_hash and mp.match_id <> p_match) then
    raise exception 'Bu fotoğraf başka bir maçta kullanılmış';
  end if;

  insert into match_photos (match_id, uploader, path, hash, ig_consent)
  values (p_match, auth.uid(), p_path, p_hash, coalesce(p_consent, false))
  on conflict (match_id) do update
    set uploader = excluded.uploader,
        path = excluded.path,
        hash = excluded.hash,
        ig_consent = excluded.ig_consent,
        updated_at = now()
    where match_photos.uploader = auth.uid();   -- sadece yükleyen değiştirebilir
end $$;

revoke all on function public.claim_match_photo(uuid, text, text, boolean) from public, anon;
grant execute on function public.claim_match_photo(uuid, text, text, boolean) to authenticated;

-- ============================================================
-- 8) "Bu maç oynandı" onayı RPC (yükleyen onaylayamaz)
-- ============================================================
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
end $$;

revoke all on function public.approve_match(uuid) from public, anon;
grant execute on function public.approve_match(uuid) to authenticated;
