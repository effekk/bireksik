-- 35_padel_ready_fix.sql
-- Padel 2'ye 2 oynanır: maçı açanın tarafı en fazla 2 kişi olabilir.
-- Eski varsayılan (ready=3) yüzünden bazı padel ilanları açanın tarafında
-- 3 kişi görünüyordu ("Refik ve 2 arkadaşı" ama kortta 2 kişi). Bunları 2'ye sabitle.
-- Sadece hatalı padel satırlarına dokunur. Güvenle tekrar çalıştırılabilir.

update public.matches
set ready = 2
where sport = 'padel' and ready > 2;

-- Kontrol: artık 2'den büyük padel satırı kalmamalı (0 dönmeli)
-- select count(*) from public.matches where sport = 'padel' and ready > 2;
