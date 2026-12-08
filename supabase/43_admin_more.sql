-- 43_admin_more.sql
-- Admin (is_dev) ek araçlar: maç düzenleme, duyuru, şikayet listesi, maç sabitleme.
-- Hepsi _require_admin() ile korunur. Güvenle tekrar çalıştırılabilir.

-- 1) Maç düzenleme (yer / seviye / kişi sayısı / tarih-saat / not)
create or replace function public.admin_edit_match(
  p_match uuid, p_place text, p_level text, p_size int, p_starts timestamptz, p_note text
) returns void language plpgsql security definer set search_path = public as $$
declare m matches%rowtype;
begin
  perform _require_admin();
  select * into m from matches where id = p_match;
  if not found then raise exception 'Maç bulunamadı.'; end if;
  if p_size is not null and p_size <= m.ready then
    raise exception 'Kişi sayısı, hazır olan kişiden büyük olmalı.';
  end if;
  update matches set
    place     = coalesce(nullif(trim(p_place), ''), place),
    level     = coalesce(nullif(trim(p_level), ''), level),
    size      = coalesce(p_size, size),
    starts_at = coalesce(p_starts, starts_at),
    note      = coalesce(p_note, note)
  where id = p_match;
end $$;
grant execute on function public.admin_edit_match(uuid, text, text, int, timestamptz, text) to authenticated;

-- 2) Duyuru: tüm kullanıcılara uygulama bildirimi (+ istenirse e-posta)
create or replace function public.admin_broadcast(p_text text, p_email boolean default false)
returns int language plpgsql security definer set search_path = public as $$
declare r record; n int := 0; mail text;
begin
  perform _require_admin();
  if p_text is null or length(trim(p_text)) < 2 then raise exception 'Mesaj çok kısa.'; end if;
  for r in select id from profiles loop
    perform _notify(r.id, 'announce', p_text, null);   -- 'announce' maile açık değil: sadece uygulama içi
    n := n + 1;
  end loop;
  if coalesce(p_email, false) then
    for mail in select u.email from auth.users u join profiles p on p.id = u.id where u.email is not null loop
      perform _send_email(mail, 'BirEksik · Duyuru 📣', _email_html(p_text, null));
    end loop;
  end if;
  return n;
end $$;
grant execute on function public.admin_broadcast(text, boolean) to authenticated;

-- 3) Şikayet listesi (site içi kutu)
create or replace function public.admin_reports()
returns table (
  id bigint, created_at timestamptz, reason text, detail text,
  reporter uuid, reporter_name text, reported uuid, reported_name text
) language plpgsql stable security definer set search_path = public as $$
begin
  perform _require_admin();
  return query
    select r.id, r.created_at, r.reason, r.detail,
           r.reporter, rp.name, r.reported, rd.name
    from reports r
    left join profiles rp on rp.id = r.reporter
    left join profiles rd on rd.id = r.reported
    order by r.created_at desc
    limit 100;
end $$;
grant execute on function public.admin_reports() to authenticated;

-- 4) Maç sabitleme (feed'de öne çıkar)
alter table public.matches
  add column if not exists pinned boolean not null default false;

create or replace function public.admin_pin_match(p_match uuid, p_flag boolean)
returns void language plpgsql security definer set search_path = public as $$
begin
  perform _require_admin();
  update matches set pinned = coalesce(p_flag, true) where id = p_match;
end $$;
grant execute on function public.admin_pin_match(uuid, boolean) to authenticated;
