-- 33_host_side.sql
-- Padel'de maçı açan (host) da taraf (Üst/Alt) seçebilsin.
-- Host joins tablosunda olmadığı için tarafı matches.host_pos'ta tutulur.
-- Güvenle tekrar çalıştırılabilir.

alter table public.matches
  add column if not exists host_pos text not null default 'Üst';

alter table public.matches drop constraint if exists matches_host_pos_check;
alter table public.matches add constraint matches_host_pos_check
  check (host_pos in ('Üst', 'Alt'));

-- Host kendi tarafını değiştirir (yalnızca maçı açan, padel maçında)
create or replace function public.set_host_side(p_match uuid, p_side text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if p_side not in ('Üst', 'Alt') then
    raise exception 'Geçersiz taraf';
  end if;
  update matches
     set host_pos = p_side
   where id = p_match and host = auth.uid() and sport = 'padel';
  if not found then
    raise exception 'Bu maçı sen açmadın ya da padel değil';
  end if;
end $$;

revoke all on function public.set_host_side(uuid, text) from public, anon;
grant execute on function public.set_host_side(uuid, text) to authenticated;
