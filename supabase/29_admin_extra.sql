-- 29_admin_extra.sql
-- Admin çekiliş sayfası için ek RPC'ler. 27'den sonra çalıştır.
-- Güvenle tekrar çalıştırılabilir.

-- Tüm katılımcılar (diskalifiyeler dahil) — DQ aç/kapa yönetimi için
create or replace function public.admin_all_players()
returns table (user_id uuid, name text, tickets int, disqualified boolean)
language plpgsql stable security definer set search_path = public as $$
begin
  perform _require_admin();
  return query
    select p.id,
           coalesce(nullif(p.name, ''), 'Oyuncu'),
           coalesce((select sum(cp.pts) from campaign_points cp where cp.user_id = p.id), 0)::int,
           p.disqualified
    from profiles p
    where exists (select 1 from campaign_points cp where cp.user_id = p.id)
    order by 3 desc, 2 asc;
end $$;
grant execute on function public.admin_all_players() to authenticated;

-- Yüklenen fotoğraflar — IG paylaşım izni + şüpheli işaretleme için
create or replace function public.admin_photos()
returns table (
  match_id uuid, place text, starts_at timestamptz, uploader text,
  ig_consent boolean, flagged boolean, approvals int, path text
)
language plpgsql stable security definer set search_path = public as $$
begin
  perform _require_admin();
  return query
    select m.id, m.place, m.starts_at,
           coalesce(nullif(pr.name, ''), 'Oyuncu'),
           p.ig_consent, m.flagged,
           (select count(*)::int from match_photo_approvals a where a.match_id = m.id and a.voter <> p.uploader),
           p.path
    from match_photos p
    join matches m on m.id = p.match_id
    left join profiles pr on pr.id = p.uploader
    order by m.starts_at desc
    limit 100;
end $$;
grant execute on function public.admin_photos() to authenticated;
