-- 40_photo_email.sql
-- Bir maça İLK fotoğraf eklenince, o maçın diğer oyuncularına (yükleyen hariç)
-- "fotoğraf eklendi, çekiliş hakkın için maçın oynandığını onayla" bildirimi + e-postası.
-- E-postadaki "Maça git" linki maç sayfasını açar; orada onay butonu var.
-- Güvenle tekrar çalıştırılabilir. (36 ve 10/30'dan sonra çalıştır.)

-- 1) 'photo' türünü e-posta tetikleyicisine ekle
create or replace function public._email_notification()
returns trigger language plpgsql security definer set search_path = public as $$
declare mail text; subj text;
begin
  if new.kind not in ('join', 'left', 'promoted', 'reminder', 'cancelled', 'removed', 'invite', 'photo') then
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
    when 'photo'     then 'BirEksik · Maçına fotoğraf eklendi — onayla 📸'
    else 'BirEksik' end;
  perform _send_email(mail, subj, _email_html(new.text, new.match_id));
  return new;
end $$;

-- 2) claim_match_photo: ilk foto eklenince diğer oyunculara bildir (24s pencere)
create or replace function public.claim_match_photo(
  p_match uuid, p_hash text, p_path text, p_consent boolean
) returns void language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); v_existed boolean; m matches%rowtype; upname text; whentxt text; msg text; r record;
begin
  if not public._is_participant(p_match, me) then
    raise exception 'Bu maçta oyuncu değilsin';
  end if;
  if not public._photo_window_open(p_match) then
    raise exception 'Fotoğraf yükleme süresi dolmuş (maç + 24 saat)';
  end if;
  if exists (select 1 from match_photos mp where mp.hash = p_hash and mp.match_id <> p_match) then
    raise exception 'Bu fotoğraf başka bir maçta kullanılmış';
  end if;

  select exists (select 1 from match_photos where match_id = p_match) into v_existed;

  insert into match_photos (match_id, uploader, path, hash, ig_consent)
  values (p_match, me, p_path, p_hash, coalesce(p_consent, false))
  on conflict (match_id) do update
    set uploader = excluded.uploader,
        path = excluded.path,
        hash = excluded.hash,
        ig_consent = excluded.ig_consent,
        updated_at = now()
    where match_photos.uploader = me;

  -- Yalnızca ilk fotoğrafta bildir (foto değişiminde tekrar mail gitmesin)
  if not v_existed then
    select * into m from matches where id = p_match;
    select name into upname from profiles where id = me;
    whentxt := to_char(m.starts_at at time zone 'Europe/Istanbul', 'DD.MM') || ' · ' || m.place;
    msg := coalesce(upname, 'Bir oyuncu') || ' ' || whentxt
           || ' maçına fotoğraf ekledi. Çekiliş hakkın için maçın oynandığını onayla.';
    if m.host <> me then
      perform _notify(m.host, 'photo', msg, p_match);
    end if;
    for r in select user_id from joins where match_id = p_match and user_id <> me loop
      perform _notify(r.user_id, 'photo', msg, p_match);
    end loop;
  end if;
end $$;
revoke all on function public.claim_match_photo(uuid, text, text, boolean) from public, anon;
grant execute on function public.claim_match_photo(uuid, text, text, boolean) to authenticated;
