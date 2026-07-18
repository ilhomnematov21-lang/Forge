create table if not exists public.health_logs (
  id         uuid        primary key default gen_random_uuid(),
  user_id    uuid        not null references auth.users(id) on delete cascade,
  type       text        not null, -- 'steps' | 'sleep_hours' | 'heart_rate'
  value      numeric     not null,
  source     text        not null default 'manual', -- 'manual' | 'healthkit' | 'health_connect'
  logged_at  timestamptz not null default now()
);

create index if not exists health_logs_user_type_idx
  on public.health_logs (user_id, type, logged_at desc);

alter table public.health_logs enable row level security;

create policy "health_logs: own crud" on public.health_logs
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
