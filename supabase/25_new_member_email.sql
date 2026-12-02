-- 25_new_member_email.sql
-- Yeni bir üye kaydını tamamladığında (onboarding) bireksik.app@gmail.com'a
-- üyenin bilgileriyle bir e-posta gönderir.
-- ÖN KOŞUL: 10_email_notifications.sql çalışmış, app_config'de resend_key + from_email dolu.
-- Güvenle tekrar çalıştırılabilir.

-- Bildirimin gideceği adres (istersen değiştir)
insert into public.app_config (key, value) values ('new_member_email', 'bireksik.app@gmail.com')
  on conflict (key) do update set value = excluded.value;

create or replace function public._email_new_member()
returns trigger language plpgsql security definer set search_path = public as $$
declare hedef text; eposta text; body text;
begin
  -- yalnızca onboarding yeni tamamlandığında
  if new.onboarded is not true then return new; end if;
  if tg_op = 'UPDATE' and old.onboarded is true then return new; end if;

  select value into hedef from app_config where key = 'new_member_email';
  if hedef is null or hedef = '' then return new; end if;
  select email into eposta from auth.users where id = new.id;

  body := '<div style="background:#f2f5f1;padding:28px 16px;font-family:-apple-system,Segoe UI,Roboto,Arial,sans-serif;">'
    || '<div style="max-width:460px;margin:0 auto;background:#fff;border-radius:14px;border:1px solid #e3e8e3;overflow:hidden;">'
    || '<div style="background:#0e6b43;padding:16px 22px;color:#fff;font-weight:800;font-size:20px;">BirEksik · Yeni üye 🎉</div>'
    || '<div style="padding:24px 22px;color:#13201a;font-size:15px;line-height:1.6;">'
    || '<p style="margin:0 0 10px;"><b>İsim:</b> ' || coalesce(nullif(new.name, ''), '-') || '</p>'
    || '<p style="margin:0 0 10px;"><b>E-posta:</b> ' || coalesce(eposta, '-') || '</p>'
    || '<p style="margin:0 0 10px;"><b>Yaş:</b> ' || coalesce(new.age::text, '-') || ' &nbsp; <b>Cinsiyet:</b> ' || coalesce(new.gender, '-') || '</p>'
    || '<p style="margin:0 0 10px;"><b>Sporlar:</b> ' || coalesce(array_to_string(new.sports, ', '), '-') || '</p>'
    || '<p style="margin:0 0 10px;"><b>Telefon:</b> ' || coalesce(nullif(new.phone, ''), '-') || ' &nbsp; <b>Instagram:</b> ' || coalesce(nullif(new.instagram, ''), '-') || '</p>'
    || '<p style="margin:14px 0 0;color:#6b7a72;font-size:13px;">Kullanıcı ID: ' || new.id::text || '</p>'
    || '</div></div>'
    || '<p style="text-align:center;margin:16px 0 0;font-size:12px;color:#9baba1;">Tüm üyeleri Supabase → profiles tablosundan görebilirsin.</p></div>';

  perform _send_email(hedef, 'BirEksik · Yeni üye: ' || coalesce(nullif(new.name, ''), 'İsimsiz'), body);
  return new;
end $$;

drop trigger if exists new_member_email on public.profiles;
create trigger new_member_email
  after insert or update of onboarded on public.profiles
  for each row execute function public._email_new_member();
