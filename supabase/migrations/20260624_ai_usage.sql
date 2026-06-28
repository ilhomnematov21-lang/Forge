-- ─── ai_usage: логирование запросов к AI для rate limiting ──────────────────
create table if not exists public.ai_usage (
  id         uuid        primary key default gen_random_uuid(),
  user_id    uuid        not null references auth.users(id) on delete cascade,
  feature    text        not null default 'ai-chef',
  created_at timestamptz not null default now()
);

create index if not exists ai_usage_user_day_idx
  on public.ai_usage (user_id, created_at desc);

alter table public.ai_usage enable row level security;

-- Пользователь видит только свои записи
create policy "ai_usage: own select"
  on public.ai_usage for select
  using (auth.uid() = user_id);
