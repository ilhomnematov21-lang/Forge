-- Body measurements table (additive)
create table if not exists public.body_measurements (
  id           uuid         primary key default gen_random_uuid(),
  user_id      uuid         not null references public.profiles(id) on delete cascade,
  logged_at    timestamptz  not null default now(),
  chest_cm     numeric(5,1),
  waist_cm     numeric(5,1),
  hips_cm      numeric(5,1),
  arms_cm      numeric(5,1),
  forearms_cm  numeric(5,1),
  legs_cm      numeric(5,1),
  calves_cm    numeric(5,1),
  notes        text,
  created_at   timestamptz  not null default now()
);

alter table public.body_measurements enable row level security;

create policy "body_measurements: own crud" on public.body_measurements
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create index if not exists body_measurements_user_id_logged_at
  on public.body_measurements (user_id, logged_at desc);
