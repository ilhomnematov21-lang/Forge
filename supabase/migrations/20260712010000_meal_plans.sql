-- meal_plans: сохранённое меню питания пользователя
--
-- Один "текущий" план на пользователя — новое сохранение перезаписывает старое.
-- В отличие от ai_cache (кэш по service role), эта таблица читается/пишется
-- напрямую клиентом, поэтому RLS даёт доступ владельцу строки.

create table if not exists public.meal_plans (
  id         uuid        primary key default gen_random_uuid(),
  user_id    uuid        not null unique references auth.users(id) on delete cascade,
  calories   integer     not null,
  goal       text        not null,
  lang       text        not null,
  plan       jsonb       not null,
  updated_at timestamptz not null default now()
);

alter table public.meal_plans enable row level security;

create policy "meal_plans: own crud" on public.meal_plans
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
