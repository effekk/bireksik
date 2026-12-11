-- 49_match_messages.sql — Maç içi sohbet
-- Sadece maçı açan + o maça katılanlar (ve dev) okuyup yazabilir. match_private ile aynı mantık.

create table if not exists public.match_messages (
  id         bigint generated always as identity primary key,
  match_id   uuid not null references public.matches (id) on delete cascade,
  user_id    uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  body       text not null check (char_length(body) between 1 and 500),
  created_at timestamptz not null default now()
);
create index if not exists match_messages_match on public.match_messages (match_id, created_at);

alter table public.match_messages enable row level security;

-- OKUMA: açan ya da katılan (ya da dev)
drop policy if exists "sohbet: katilanlar okur" on public.match_messages;
create policy "sohbet: katilanlar okur" on public.match_messages
  for select to authenticated using (
    exists (select 1 from public.matches m where m.id = match_id and m.host = auth.uid())
    or exists (select 1 from public.joins j where j.match_id = match_messages.match_id and j.user_id = auth.uid())
    or exists (select 1 from public.profiles p where p.id = auth.uid() and p.is_dev)
  );

-- YAZMA: kendi adına + açan ya da katılan + maç iptal değil
drop policy if exists "sohbet: katilanlar yazar" on public.match_messages;
create policy "sohbet: katilanlar yazar" on public.match_messages
  for insert to authenticated with check (
    user_id = auth.uid()
    and exists (select 1 from public.matches m where m.id = match_id and m.status = 'open')
    and (
      exists (select 1 from public.matches m where m.id = match_id and m.host = auth.uid())
      or exists (select 1 from public.joins j where j.match_id = match_messages.match_id and j.user_id = auth.uid())
    )
  );

revoke update, delete on public.match_messages from anon, authenticated;
grant select, insert on public.match_messages to authenticated;

-- Canlı güncelleme (realtime) için yayına ekle
do $$ begin
  alter publication supabase_realtime add table public.match_messages;
exception when duplicate_object then null; when undefined_object then null; end $$;
