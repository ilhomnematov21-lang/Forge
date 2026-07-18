-- coach_messages: история диалога с AI-тренером
--
-- Один непрерывный диалог на пользователя (без списка отдельных бесед).
-- "Очистить" в приложении удаляет все строки пользователя.

create table if not exists public.coach_messages (
  id         uuid        primary key default gen_random_uuid(),
  user_id    uuid        not null references auth.users(id) on delete cascade,
  role       text        not null check (role in ('user', 'assistant')),
  content    text        not null,
  created_at timestamptz not null default now()
);

alter table public.coach_messages enable row level security;

create policy "coach_messages: own crud" on public.coach_messages
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create index if not exists coach_messages_user_created_idx
  on public.coach_messages (user_id, created_at);
