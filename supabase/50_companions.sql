-- 50_companions.sql — "Yanında gelecek arkadaşın" artık BirEksik hesabı seçilerek eklenebilir.
-- plus/ready sayıları aynen korunur; companions = bu ekstraların içindeki İSİMLİ (hesaplı) olanlar.

alter table public.joins   add column if not exists companions      uuid[] not null default '{}';
alter table public.matches add column if not exists host_companions uuid[] not null default '{}';

-- join_match'i p_companions alacak şekilde yeniden tanımla (eski 4 parametreli imzayı kaldır)
drop function if exists public.join_match(uuid, int, text, text);

create or replace function public.join_match(
  p_match uuid, p_plus int default 0, p_team text default null, p_pos text default null, p_companions uuid[] default '{}'
) returns void language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  m matches%rowtype;
  my_trust int;
  free_left int;
  open_total int;
  pos_open int;
  myname text;
  comp uuid[];
begin
  if me is null then raise exception 'Giriş yapmalısın.'; end if;

  select * into m from matches where id = p_match for update;
  if not found or m.status <> 'open' then raise exception 'Bu maç artık açık değil.'; end if;
  if m.starts_at <= now() then raise exception 'Bu maç başladı ya da bitti.'; end if;
  if m.host = me then raise exception 'Kendi açtığın maça katılamazsın.'; end if;
  if exists (select 1 from joins where match_id = p_match and user_id = me) then
    raise exception 'Bu maça zaten katıldın.';
  end if;

  select trust into my_trust from profiles where id = me;
  if my_trust < m.min_trust then
    raise exception 'Bu maç için en az % Güven Puanı gerekiyor.', m.min_trust;
  end if;
  if my_trust < 50 then
    raise exception 'Güven Puanın 50''nin altında olduğu için şu an maçlara katılamıyorsun.';
  end if;

  free_left := (m.size - m.ready) - _filled(p_match);
  if free_left <= 0 then raise exception 'Kadro dolu. Yedek listesine yazılabilirsin.'; end if;

  -- İsimli arkadaşlar: benzersiz, kendisi değil, gerçek profil
  comp := coalesce(p_companions, '{}');
  comp := (select coalesce(array_agg(distinct c), '{}')
           from unnest(comp) c
           where c <> me and exists (select 1 from profiles where id = c));

  if m.mode = 'team' then
    if p_team is null or char_length(trim(p_team)) = 0 then raise exception 'Takım adı yazmalısın.'; end if;
    if coalesce(array_length(comp, 1), 0) > free_left - 1 then raise exception 'Çok fazla arkadaş eklendi.'; end if;
    insert into joins (match_id, user_id, plus, team, companions) values (p_match, me, free_left - 1, trim(p_team), comp);
  else
    if p_plus < 0 or p_plus > free_left - 1 then raise exception 'Bu kadar kişilik yer yok.'; end if;
    if coalesce(array_length(comp, 1), 0) > p_plus then raise exception 'İsimli arkadaş sayısı, getireceğin kişi sayısından fazla olamaz.'; end if;
    open_total := _open_pos_total(p_match);
    if p_pos is not null then
      select greatest(0, coalesce((m.wanted ->> p_pos)::int, 0)
               - (select count(*) from joins where match_id = p_match and pos = p_pos))
        into pos_open;
      if pos_open > 0 then
        if (free_left - open_total) < p_plus then raise exception 'Arkadaşların için yeterli serbest yer yok.'; end if;
      else
        if (free_left - open_total) < 1 + p_plus then raise exception 'Kalan yerler sadece aranan pozisyonlar için.'; end if;
      end if;
    else
      if (free_left - open_total) < 1 + p_plus then raise exception 'Kalan yerler sadece aranan pozisyonlar için.'; end if;
    end if;
    insert into joins (match_id, user_id, plus, pos, companions) values (p_match, me, p_plus, p_pos, comp);
  end if;

  delete from waitlist where match_id = p_match and user_id = me;

  select name into myname from profiles where id = me;
  perform _notify(m.host, 'join',
    '⚡ Kadron büyüyor! ' || coalesce(myname, 'Bir oyuncu') || ' maçına katıldı 🎉  ' || _tr_datetime(m.starts_at) || ' · ' || m.place || '. Hadi sahaya!', p_match);
end $$;
grant execute on function public.join_match(uuid, int, text, text, uuid[]) to authenticated;
