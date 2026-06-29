-- analytics_events: минимальное отслеживание активации и удержания
--
-- Принцип: ОДНА таблица событий. Никаких внешних аналитических сервисов
-- на ранней стадии — на 50 пользователей хватит простых SQL-запросов.
--
-- Допустимые события:
--   app_open        — открытие приложения (для D1/D7 retention)
--   onboarding_done — дошёл до конца онбординга (воронка активации)
--   first_food_log  — ПЕРВЫЙ залогированный приём пищи (активация)
--   first_workout   — ПЕРВАЯ завершённая тренировка (активация)
--   food_log        — любой залогированный приём пищи (привычка/частота)
--   workout_done    — любая завершённая тренировка (привычка/частота)
--   ai_chef_used    — использование AI-шефа (нужна ли фича-дифференциатор)

create table if not exists public.analytics_events (
  id         uuid        primary key default gen_random_uuid(),
  user_id    uuid        not null references auth.users(id) on delete cascade,
  event      text        not null,
  meta       jsonb,
  created_at timestamptz not null default now()
);

create index if not exists analytics_events_user_time_idx
  on public.analytics_events (user_id, created_at desc);

create index if not exists analytics_events_event_time_idx
  on public.analytics_events (event, created_at desc);

alter table public.analytics_events enable row level security;

create policy "analytics_events: own insert"
  on public.analytics_events for insert
  with check (auth.uid() = user_id);

create policy "analytics_events: own select"
  on public.analytics_events for select
  using (auth.uid() = user_id);
