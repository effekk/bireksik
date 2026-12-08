-- 37_valid_matches_24h.sql
-- Geçerli maç kuralındaki fotoğraf penceresini 12 saatten 24 saate çıkar
-- (yükleme penceresiyle tutarlı olsun diye — bkz. 36_photo_window_24h.sql).
-- Sadece valid_matches görünümünü günceller; puan/çekiliş mantığı aynı kalır.
-- Güvenle tekrar çalıştırılabilir.

create or replace view public.valid_matches as
select m.id as match_id, m.host, m.starts_at
from matches m
join match_photos p on p.match_id = m.id
join match_account_count c on c.match_id = m.id
where m.status = 'open'
  and m.flagged = false
  and now() > m.starts_at
  and c.accounts >= 3
  and p.created_at <= m.starts_at + interval '24 hours'
  and (select count(*) from match_photo_approvals a
         where a.match_id = m.id and a.voter <> p.uploader) >= 2;
