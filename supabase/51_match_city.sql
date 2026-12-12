-- 51_match_city.sql — Maça şehir bilgisi (İzmir / Kuşadası ...). Elle yazılan sahalarda da
-- harita/hava/takvim doğru şehre baksın diye. Varsayılan İzmir (mevcut maçlar İzmir sayılır).

alter table public.matches add column if not exists city text not null default 'İzmir';
