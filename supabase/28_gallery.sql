-- 28_gallery.sql
-- "Bu haftanın maçları": son 7 günde oynanmış ve fotoğraf eklenmiş maçlar,
-- herkesin görebileceği bir galeri. (Instagram paylaşımı için de kaynak.)
-- Güvenle tekrar çalıştırılabilir.

create or replace function public.gallery_matches()
returns table (
  match_id uuid, sport text, place text, starts_at timestamptz,
  path text, uploader text, ig_consent boolean
)
language sql stable security definer set search_path = public as $$
  select m.id, m.sport, m.place, m.starts_at,
         p.path,
         coalesce(nullif(pr.name, ''), 'Oyuncu') as uploader,
         p.ig_consent
  from match_photos p
  join matches m on m.id = p.match_id
  left join profiles pr on pr.id = p.uploader
  where m.status = 'open'
    and now() > m.starts_at
    and m.starts_at >= now() - interval '7 days'
    and m.flagged = false
  order by m.starts_at desc
  limit 60;
$$;

grant execute on function public.gallery_matches() to anon, authenticated;
