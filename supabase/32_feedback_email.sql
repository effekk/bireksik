-- 32_feedback_email.sql
-- Sayfa altındaki İletişim/İstek/Şikayet/Öneri formu (feedback) gelince
-- uygulama mailine (app_config.admin_email) e-posta gönderir.
-- 12_feedback.sql ve 10_email_notifications.sql'den sonra çalıştır.
-- Güvenle tekrar çalıştırılabilir. (Bu, 2026-12-03'te canlı DB'de uygulandı.)

create or replace function public._email_feedback()
returns trigger language plpgsql security definer set search_path = public as $$
declare adm text; eposta text; kisi text; etiket text;
begin
  select value into adm from app_config where key = 'admin_email';
  if adm is null or adm = '' then return new; end if;
  select name into kisi from profiles where id = new.user_id;
  select email into eposta from auth.users where id = new.user_id;
  etiket := case new.kind
    when 'oneri' then 'Öneri'
    when 'istek' then 'İstek'
    when 'sikayet' then 'Şikayet'
    else 'İletişim' end;
  perform _send_email(adm, 'BirEksik · ' || etiket || ': yeni mesaj',
    '<div style="font-family:Arial,sans-serif;padding:20px;color:#13201a;">'
    || '<h2 style="color:#0e6b43;">Yeni ' || etiket || '</h2>'
    || '<p><b>Kişi:</b> ' || coalesce(nullif(kisi, ''), '-') || ' (' || coalesce(eposta, '-') || ')</p>'
    || case when new.contact is not null and new.contact <> '' then '<p><b>Dönüş:</b> ' || new.contact || '</p>' else '' end
    || '<p><b>Mesaj:</b></p><p style="white-space:pre-wrap;">' || new.message || '</p></div>');
  return new;
end $$;

drop trigger if exists feedback_email on public.feedback;
create trigger feedback_email after insert on public.feedback
  for each row execute function public._email_feedback();
