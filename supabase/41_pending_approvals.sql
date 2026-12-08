-- 41_pending_approvals.sql
-- "Bu maç oynandı mı?" bandı için: bana onay bekleyen maçlar.
-- Koşul: oyuncusuyum + fotoğraf var + fotoğrafı ben yüklemedim + henüz onaylamadım
--        + maç başlamış + son 7 gün + henüz geçerli sayılmamış (2 onaya ulaşmamış).
-- Güvenle tekrar çalıştırılabilir.

create or replace function public.my_pending_approvals()
returns table (match_id uuid, sport text, place text, starts_at timestamptz)
language sql stable security definer set search_path = public as $$
  select m.id, m.sport, m.place, m.starts_at
  from matches m
  join match_photos p on p.match_id = m.id
  where m.status = 'open'
    and now() > m.starts_at
    and m.starts_at >= now() - interval '7 days'
    and p.uploader <> auth.uid()
    and public._is_participant(m.id, auth.uid())
    and not exists (select 1 from match_photo_approvals a
                    where a.match_id = m.id and a.voter = auth.uid())
    and not exists (select 1 from valid_matches v where v.match_id = m.id)
  order by m.starts_at desc;
$$;
grant execute on function public.my_pending_approvals() to authenticated;
