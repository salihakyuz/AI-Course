-- AI kursu: ilerleme senkronu için Supabase şeması.
-- Supabase panelinde SQL Editor'de bir kez çalıştırılır.
-- Proje ayarı: "Grant API access to new tables automatically" kapalı, "Enable RLS automatically" açık.

create table public.progress (
  user_id uuid primary key references auth.users on delete cascade,
  data jsonb not null default '{}',
  updated_at timestamptz not null default now(),
  constraint size_limit check (pg_column_size(data) < 32768)
);
alter table public.progress enable row level security;

-- Yalnızca giriş yapmış kullanıcılar tabloya erişebilir; anon erişimi yok.
grant select, insert, update, delete on public.progress to authenticated;

-- Her kullanıcı yalnızca kendi satırını görür ve değiştirir.
create policy "kendi kaydini oku" on public.progress
  for select to authenticated using (auth.uid() = user_id);
create policy "kendi kaydini ekle" on public.progress
  for insert to authenticated with check (auth.uid() = user_id);
create policy "kendi kaydini guncelle" on public.progress
  for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "kendi kaydini sil" on public.progress
  for delete to authenticated using (auth.uid() = user_id);

-- "Hesabımı sil": kullanıcı yalnızca kendini silebilir; progress satırı cascade ile silinir.
create function public.delete_me() returns void
language sql security definer set search_path = '' as
$$ delete from auth.users where id = auth.uid(); $$;
revoke execute on function public.delete_me() from anon, public;
grant execute on function public.delete_me() to authenticated;
