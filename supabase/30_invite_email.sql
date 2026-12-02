-- 30_invite_email.sql
-- Bir ilana/maça davet edilince davet edilen kişiye e-posta gitsin.
-- Bildirim e-posta tetikleyicisine 'invite' türünü ekler.
-- Güvenle tekrar çalıştırılabilir. (14'ten sonra çalıştır.)

create or replace function public._email_notification()
returns trigger language plpgsql security definer set search_path = public as $$
declare mail text; subj text;
begin
  if new.kind not in ('join', 'left', 'promoted', 'reminder', 'cancelled', 'removed', 'invite') then
    return new;
  end if;
  select email into mail from auth.users where id = new.user_id;
  if mail is null then return new; end if;
  subj := case new.kind
    when 'reminder'  then 'BirEksik · Maça az kaldı — geliyor musun? 🔥'
    when 'cancelled' then 'BirEksik · Maç iptal edildi'
    when 'promoted'  then 'BirEksik · Sıra sende, kadrodasın! 🎉'
    when 'join'      then 'BirEksik · Kadron büyüyor! 🎉'
    when 'left'      then 'BirEksik · Bir oyuncu ayrıldı'
    when 'removed'   then 'BirEksik · Maç kadrosu güncellendi'
    when 'invite'    then 'BirEksik · Bir maça davet edildin! 🎾'
    else 'BirEksik' end;
  perform _send_email(mail, subj, _email_html(new.text, new.match_id));
  return new;
end $$;

-- Tetikleyici zaten notifications tablosunda tanımlı; fonksiyon güncellendi.
