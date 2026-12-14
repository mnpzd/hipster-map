-- Supabase schema for Hipster Map
-- Run this in Supabase SQL Editor

-- Таблица places
create table places (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (char_length(name) > 0),
  note text check (char_length(note) <= 200),
  lat double precision not null,
  lng double precision not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Индекс для быстрого поиска мест пользователя
create index places_user_id_idx on places(user_id);

-- Индекс для гео-запросов (в будущем)
create index places_lat_lng_idx on places(lat, lng);

-- Включаем RLS
alter table places enable row level security;

-- Политики для places
create policy "Users can view their own places"
  on places for select
  using (auth.uid() = user_id);

create policy "Users can insert their own places"
  on places for insert
  with check (auth.uid() = user_id);

create policy "Users can update their own places"
  on places for update
  using (auth.uid() = user_id);

create policy "Users can delete their own places"
  on places for delete
  using (auth.uid() = user_id);

-- Grant schema/table access to authenticated users
-- (RLS policies above enforce row-level isolation)
grant usage on schema public to authenticated;
grant select, insert, update, delete on table public.places to authenticated;
