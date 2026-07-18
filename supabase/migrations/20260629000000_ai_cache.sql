-- ai_cache: кэш ответов AI-функций для экономии токенов
--
-- Доступ только через service role (Edge Functions).
-- cache_key — уникальный идентификатор запроса:
--   ai-meal-plan : "meal-plan:{rounded_calories}:{goal}:{lang}"
--   ai-chef text : "chef-text:{sha256(sorted_ingredients)}"
--
-- Стратегия: при cache hit не вызываем Claude и не списываем лимит.
-- TTL:
--   ai-meal-plan  — 7 дней (план питания меняется редко)
--   ai-chef       — 24 часа (рецепты из тех же ингредиентов одинаковые)

create table if not exists public.ai_cache (
  id         uuid        primary key default gen_random_uuid(),
  cache_key  text        not null unique,
  feature    text        not null,
  response   jsonb       not null,
  hits       integer     not null default 0,
  created_at timestamptz not null default now(),
  expires_at  timestamptz not null
);

-- RLS включён без политик: service role обходит RLS,
-- anon/authenticated ключи не получат ни одной строки.
alter table public.ai_cache enable row level security;

-- Индекс по cache_key (unique constraint уже создаёт его, но явно для ясности)
-- Для периодической очистки просроченных записей
create index if not exists ai_cache_expires_idx
  on public.ai_cache (expires_at);
