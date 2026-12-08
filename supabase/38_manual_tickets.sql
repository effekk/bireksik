-- 38_manual_tickets.sql
-- Çekiliş haklarını manuel ayarlama: profiles.extra_tickets kolonu.
-- Toplam hak = geçerli maçlardan gelen puanlar + extra_tickets.
-- Table Editor'dan extra_tickets'ı değiştirerek kişiye hak ekleyip çıkarabilirsin
-- (negatif değer = hak düşürür). Güvenle tekrar çalıştırılabilir.

alter table public.profiles
  add column if not exists extra_tickets int not null default 0;

-- Hak sayımına extra_tickets'ı kat
create or replace view public.raffle_tickets as
select p.id as user_id, p.name,
       (coalesce(sum(cp.pts), 0) + coalesce(p.extra_tickets, 0))::int as tickets
from profiles p
left join campaign_points cp on cp.user_id = p.id
where p.disqualified = false
group by p.id, p.name, p.extra_tickets
having (coalesce(sum(cp.pts), 0) + coalesce(p.extra_tickets, 0)) > 0;
