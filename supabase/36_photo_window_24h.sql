-- 36_photo_window_24h.sql
-- Maç fotoğrafı yükleme penceresini 12 saatten 24 saate çıkar.
-- _photo_window_open storage politikaları tarafından da kullanıldığı için,
-- fonksiyonu güncellemek hem RPC'yi hem storage kurallarını otomatik günceller.
-- Güvenle tekrar çalıştırılabilir.

create or replace function public._photo_window_open(p_match uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from matches m
    where m.id = p_match
      and now() >= m.starts_at
      and now() <= m.starts_at + interval '24 hours'
  );
$$;

create or replace function public.claim_match_photo(
  p_match uuid, p_hash text, p_path text, p_consent boolean
) returns void language plpgsql security definer set search_path = public as $$
begin
  if not public._is_participant(p_match, auth.uid()) then
    raise exception 'Bu maçta oyuncu değilsin';
  end if;
  if not public._photo_window_open(p_match) then
    raise exception 'Fotoğraf yükleme süresi dolmuş (maç + 24 saat)';
  end if;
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
    where match_photos.uploader = auth.uid();
end $$;

revoke all on function public.claim_match_photo(uuid, text, text, boolean) from public, anon;
grant execute on function public.claim_match_photo(uuid, text, text, boolean) to authenticated;
