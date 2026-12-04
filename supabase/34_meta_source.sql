-- 34_meta_source.sql
-- Üyelik kaynağı (reklam ölçümü): profiles.source + admin sayım RPC'si.
-- Güvenle tekrar çalıştırılabilir.

-- 1) Kaynak kolonu (ör: 'meta'). Reklam linkindeki utm_source buraya yazılır.
alter table public.profiles
  add column if not exists source text check (source is null or char_length(source) <= 40);

-- 2) Admin: kaynağa göre üye sayısı
create or replace function public.admin_source_counts()
returns table (source text, members int)
language plpgsql stable security definer set search_path = public as $$
begin
  perform _require_admin();
  return query
    select coalesce(nullif(p.source, ''), '(bilinmiyor)') as source,
           count(*)::int as members
    from profiles p
    group by 1
    order by 2 desc;
end $$;
grant execute on function public.admin_source_counts() to authenticated;
