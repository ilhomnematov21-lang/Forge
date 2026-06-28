-- ─── Personal Records ────────────────────────────────────────────────────────
create table if not exists public.personal_records (
  id            uuid        primary key default gen_random_uuid(),
  user_id       uuid        not null references auth.users(id) on delete cascade,
  exercise_name text        not null,
  weight_kg     numeric(6,2),
  reps          integer,
  one_rm        numeric(6,2),
  achieved_at   timestamptz not null default now()
);

create index if not exists pr_user_exercise_idx
  on public.personal_records (user_id, exercise_name, achieved_at desc);

alter table public.personal_records enable row level security;

create policy "personal_records: own crud" on public.personal_records
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- ─── Workout Templates ────────────────────────────────────────────────────────
create table if not exists public.workout_templates (
  id         uuid        primary key default gen_random_uuid(),
  user_id    uuid        not null references auth.users(id) on delete cascade,
  title      text        not null,
  exercises  jsonb       not null default '[]',
  created_at timestamptz not null default now()
);

alter table public.workout_templates enable row level security;

create policy "workout_templates: own crud" on public.workout_templates
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- ─── Achievements ─────────────────────────────────────────────────────────────
create table if not exists public.user_achievements (
  id          uuid        primary key default gen_random_uuid(),
  user_id     uuid        not null references auth.users(id) on delete cascade,
  key         text        not null,
  unlocked_at timestamptz not null default now(),
  unique(user_id, key)
);

alter table public.user_achievements enable row level security;

create policy "user_achievements: own select" on public.user_achievements
  for select using (auth.uid() = user_id);

create policy "user_achievements: own insert" on public.user_achievements
  for insert with check (auth.uid() = user_id);
