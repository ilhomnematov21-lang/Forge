-- ============================================================
-- Sport AI — полная схема базы данных
-- Вставь этот файл целиком в Supabase → SQL Editor → Run
-- ============================================================

-- ────────────────────────────────────────────────────────────
-- 1. PROFILES (профиль пользователя)
-- ────────────────────────────────────────────────────────────
create table if not exists public.profiles (
  id            uuid primary key references auth.users(id) on delete cascade,
  name          text,
  avatar_url    text,
  weight_kg     numeric(5,2),
  height_cm     integer,
  goal          text check (goal in ('lose_weight','gain_muscle','maintain')) default 'maintain',
  daily_calories_goal integer,
  created_at    timestamptz default now() not null
);

alter table public.profiles enable row level security;

create policy "profiles: own read"   on public.profiles for select using (auth.uid() = id);
create policy "profiles: own insert" on public.profiles for insert with check (auth.uid() = id);
create policy "profiles: own update" on public.profiles for update using (auth.uid() = id);

-- Автоматически создаём профиль при регистрации
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, name)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'name', split_part(new.email, '@', 1))
  );
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();


-- ────────────────────────────────────────────────────────────
-- 2. EXERCISES (библиотека упражнений)
-- ────────────────────────────────────────────────────────────
create table if not exists public.exercises (
  id            uuid primary key default gen_random_uuid(),
  name          text not null,
  muscle_group  text not null,
  description   text,
  is_custom     boolean default false,
  user_id       uuid references auth.users(id) on delete cascade,
  created_at    timestamptz default now() not null
);

alter table public.exercises enable row level security;

-- Все видят встроенные (is_custom = false); свои кастомные видит только автор
create policy "exercises: read public" on public.exercises
  for select using (is_custom = false or auth.uid() = user_id);

create policy "exercises: insert own custom" on public.exercises
  for insert with check (is_custom = true and auth.uid() = user_id);

create policy "exercises: update own custom" on public.exercises
  for update using (is_custom = true and auth.uid() = user_id);

create policy "exercises: delete own custom" on public.exercises
  for delete using (is_custom = true and auth.uid() = user_id);


-- ────────────────────────────────────────────────────────────
-- 3. WORKOUTS (тренировочные сессии)
-- ────────────────────────────────────────────────────────────
create table if not exists public.workouts (
  id               uuid primary key default gen_random_uuid(),
  user_id          uuid not null references auth.users(id) on delete cascade,
  title            text not null,
  notes            text,
  started_at       timestamptz default now() not null,
  finished_at      timestamptz,
  duration_seconds integer,
  created_at       timestamptz default now() not null
);

alter table public.workouts enable row level security;

create policy "workouts: own crud" on public.workouts
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);


-- ────────────────────────────────────────────────────────────
-- 4. WORKOUT_EXERCISES (упражнения внутри тренировки)
-- ────────────────────────────────────────────────────────────
create table if not exists public.workout_exercises (
  id          uuid primary key default gen_random_uuid(),
  workout_id  uuid not null references public.workouts(id) on delete cascade,
  exercise_id uuid not null references public.exercises(id),
  order_index integer not null default 0
);

alter table public.workout_exercises enable row level security;

create policy "workout_exercises: own crud" on public.workout_exercises
  for all using (
    exists (
      select 1 from public.workouts w
      where w.id = workout_id and w.user_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.workouts w
      where w.id = workout_id and w.user_id = auth.uid()
    )
  );


-- ────────────────────────────────────────────────────────────
-- 5. WORKOUT_SETS (подходы)
-- ────────────────────────────────────────────────────────────
create table if not exists public.workout_sets (
  id                   uuid primary key default gen_random_uuid(),
  workout_exercise_id  uuid not null references public.workout_exercises(id) on delete cascade,
  set_number           integer not null,
  weight_kg            numeric(6,2),
  reps                 integer,
  duration_seconds     integer,
  completed            boolean default false,
  created_at           timestamptz default now() not null
);

alter table public.workout_sets enable row level security;

create policy "workout_sets: own crud" on public.workout_sets
  for all using (
    exists (
      select 1
      from public.workout_exercises we
      join public.workouts w on w.id = we.workout_id
      where we.id = workout_exercise_id and w.user_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1
      from public.workout_exercises we
      join public.workouts w on w.id = we.workout_id
      where we.id = workout_exercise_id and w.user_id = auth.uid()
    )
  );


-- ────────────────────────────────────────────────────────────
-- 6. FOOD_LOGS (дневник питания)
-- ────────────────────────────────────────────────────────────
create table if not exists public.food_logs (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users(id) on delete cascade,
  food_name   text not null,
  calories    numeric(7,2) not null,
  protein_g   numeric(6,2),
  carbs_g     numeric(6,2),
  fat_g       numeric(6,2),
  amount_g    numeric(7,2),
  meal_type   text check (meal_type in ('breakfast','lunch','dinner','snack')) default 'snack',
  logged_at   timestamptz default now() not null,
  created_at  timestamptz default now() not null
);

alter table public.food_logs enable row level security;

create policy "food_logs: own crud" on public.food_logs
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);


-- ────────────────────────────────────────────────────────────
-- 7. BODY_LOGS (вес и замеры тела)
-- ────────────────────────────────────────────────────────────
create table if not exists public.body_logs (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users(id) on delete cascade,
  weight_kg   numeric(5,2) not null,
  logged_at   date default current_date not null,
  notes       text,
  created_at  timestamptz default now() not null
);

alter table public.body_logs enable row level security;

create policy "body_logs: own crud" on public.body_logs
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);


-- ────────────────────────────────────────────────────────────
-- 8. SEED — встроенная библиотека упражнений
-- ────────────────────────────────────────────────────────────
insert into public.exercises (name, muscle_group, is_custom) values
  -- Грудь
  ('Жим штанги лёжа',          'Грудь',  false),
  ('Жим гантелей лёжа',        'Грудь',  false),
  ('Отжимания',                'Грудь',  false),
  ('Разводка гантелей',        'Грудь',  false),
  ('Жим в наклоне',            'Грудь',  false),
  -- Спина
  ('Подтягивания',             'Спина',  false),
  ('Тяга штанги в наклоне',    'Спина',  false),
  ('Тяга гантели одной рукой', 'Спина',  false),
  ('Горизонтальная тяга',      'Спина',  false),
  ('Становая тяга',            'Спина',  false),
  -- Ноги
  ('Приседания со штангой',    'Ноги',   false),
  ('Жим ногами',               'Ноги',   false),
  ('Выпады',                   'Ноги',   false),
  ('Разгибание ног',           'Ноги',   false),
  ('Сгибание ног',             'Ноги',   false),
  ('Подъём на носки',          'Ноги',   false),
  -- Плечи
  ('Жим гантелей сидя',        'Плечи',  false),
  ('Армейский жим',            'Плечи',  false),
  ('Разводка в стороны',       'Плечи',  false),
  ('Тяга к подбородку',        'Плечи',  false),
  -- Руки
  ('Подъём штанги на бицепс',  'Руки',   false),
  ('Молотки',                  'Руки',   false),
  ('Французский жим',          'Руки',   false),
  ('Жим узким хватом',         'Руки',   false),
  ('Разгибание на трицепс',    'Руки',   false),
  -- Пресс
  ('Скручивания',              'Пресс',  false),
  ('Планка',                   'Пресс',  false),
  ('Подъём ног',               'Пресс',  false),
  ('Велосипед',                'Пресс',  false),
  -- Кардио
  ('Бег',                      'Кардио', false),
  ('Велотренажёр',             'Кардио', false),
  ('Прыжки со скакалкой',      'Кардио', false),
  ('Эллипсоид',                'Кардио', false),
  ('Гребной тренажёр',         'Кардио', false)
on conflict do nothing;
