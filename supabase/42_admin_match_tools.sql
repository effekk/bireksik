-- 42_admin_match_tools.sql
-- Admin (is_dev) maç araçları: her maçı silebilir, her maçtan oyuncu çıkarabilir,
-- her maça oyuncu ekleyebilir. Hepsi _require_admin() ile korunur (sadece senin hesabın).
-- Güvenle tekrar çalıştırılabilir.

-- 1) Herhangi bir maçı sil (iptal et) + katılanlara bildir
create or replace function public.admin_cancel_match(p_match uuid)
returns void language plpgsql security definer set search_path = public as $$
declare m matches%rowtype; j record; whentxt text;
begin
  perform _require_admin();
  select * into m from matches where id = p_match;
  if not found then raise exception 'Maç bulunamadı.'; end if;
  if m.status <> 'open' then return; end if;
  update matches set status = 'cancelled' where id = p_match;
  whentxt := to_char(m.starts_at at time zone 'Europe/Istanbul', 'DD.MM HH24:MI') || ' · ' || m.place;
  for j in select user_id from joins where match_id = p_match and user_id <> m.host loop
    perform _notify(j.user_id, 'cancelled', 'Katıldığın maç iptal edildi: ' || whentxt, p_match);
  end loop;
  for j in select user_id from waitlist where match_id = p_match loop
    perform _notify(j.user_id, 'cancelled', 'Yedekte olduğun maç iptal edildi: ' || whentxt, p_match);
  end loop;
end $$;
grant execute on function public.admin_cancel_match(uuid) to authenticated;

-- 2) Herhangi bir maçtan oyuncu çıkar (boşalan yere yedek alır), çıkarılanı bilgilendir
create or replace function public.admin_remove_player(p_match uuid, p_user uuid)
returns void language plpgsql security definer set search_path = public as $$
declare m matches%rowtype; j joins%rowtype; freed int; w record; whentxt text;
begin
  perform _require_admin();
  select * into m from matches where id = p_match for update;
  if not found then raise exception 'Maç bulunamadı.'; end if;
  if p_user = m.host then raise exception 'Maçı açan kişi çıkarılamaz (maçı sil).'; end if;
  select * into j from joins where match_id = p_match and user_id = p_user;
  if not found then
    -- yedekte olabilir
    delete from waitlist where match_id = p_match and user_id = p_user;
    return;
  end if;
  freed := 1 + j.plus;
  delete from joins where match_id = p_match and user_id = p_user;
  whentxt := to_char(m.starts_at at time zone 'Europe/Istanbul', 'DD.MM HH24:MI') || ' · ' || m.place;
  perform _notify(p_user, 'removed', 'Bir maçtan çıkarıldın: ' || whentxt, p_match);
  if m.mode = 'players' then
    for w in select * from waitlist where match_id = p_match order by created_at limit freed loop
      insert into joins (match_id, user_id) values (p_match, w.user_id);
      delete from waitlist where match_id = p_match and user_id = w.user_id;
      perform _notify(w.user_id, 'promoted', '🎉 Sıra sende! Yedekten kadroya alındın — ' || whentxt, p_match);
    end loop;
  end if;
end $$;
grant execute on function public.admin_remove_player(uuid, uuid) to authenticated;

-- 3) Herhangi bir maça oyuncu ekle (kapasiteyi admin aşabilir), eklenene bildir
create or replace function public.admin_add_player(p_match uuid, p_user uuid, p_plus int default 0)
returns void language plpgsql security definer set search_path = public as $$
declare m matches%rowtype; whentxt text;
begin
  perform _require_admin();
  select * into m from matches where id = p_match;
  if not found then raise exception 'Maç bulunamadı.'; end if;
  if p_user = m.host then raise exception 'Bu kişi zaten maçı açan.'; end if;
  insert into joins (match_id, user_id, plus)
  values (p_match, p_user, greatest(coalesce(p_plus, 0), 0))
  on conflict (match_id, user_id) do update set plus = excluded.plus;
  -- eklenen yedekteyse yedekten çıkar
  delete from waitlist where match_id = p_match and user_id = p_user;
  whentxt := to_char(m.starts_at at time zone 'Europe/Istanbul', 'DD.MM HH24:MI') || ' · ' || m.place;
  perform _notify(p_user, 'invite', 'Bir maça eklendin: ' || whentxt, p_match);
end $$;
grant execute on function public.admin_add_player(uuid, uuid, int) to authenticated;

-- 4) Oyuncu ara (eklemek için): isim/instagram
create or replace function public.admin_search_users(q text)
returns table (id uuid, name text, instagram text, photo_url text)
language plpgsql stable security definer set search_path = public as $$
begin
  perform _require_admin();
  return query
    select p.id, p.name, p.instagram, p.photo_url
    from profiles p
    where q is not null and length(trim(q)) >= 2
      and (p.name ilike '%' || q || '%' or p.instagram ilike '%' || q || '%')
    order by p.name asc
    limit 10;
end $$;
grant execute on function public.admin_search_users(text) to authenticated;
