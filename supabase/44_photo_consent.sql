-- 44_photo_consent.sql
-- 1) Fotoğrafı yükleyen kişi, Instagram paylaşım iznini sonradan da değiştirebilsin
--    (yeni foto yüklemeden). Sadece yükleyen kendi fotoğrafının iznini değiştirir.
-- 2) Admin: Instagram'da paylaşım izni verilen fotoğrafları tek listede gör.
-- Güvenle tekrar çalıştırılabilir.

create or replace function public.set_photo_consent(p_match uuid, p_consent boolean)
returns void language plpgsql security definer set search_path = public as $$
begin
  update match_photos
  set ig_consent = coalesce(p_consent, false), updated_at = now()
  where match_id = p_match and uploader = auth.uid();
  if not found then
    raise exception 'Sadece fotoğrafı yükleyen kişi izni değiştirebilir.';
  end if;
end $$;
revoke all on function public.set_photo_consent(uuid, boolean) from public, anon;
grant execute on function public.set_photo_consent(uuid, boolean) to authenticated;

create or replace function public.admin_ig_photos()
returns table (match_id uuid, path text, place text, sport text, starts_at timestamptz, uploader_name text)
language plpgsql stable security definer set search_path = public as $$
begin
  perform _require_admin();
  return query
    select mp.match_id, mp.path, m.place, m.sport, m.starts_at, p.name
    from match_photos mp
    join matches m on m.id = mp.match_id
    left join profiles p on p.id = mp.uploader
    where mp.ig_consent = true
    order by m.starts_at desc;
end $$;
grant execute on function public.admin_ig_photos() to authenticated;
