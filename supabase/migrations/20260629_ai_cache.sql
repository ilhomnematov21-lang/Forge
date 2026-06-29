-- ai_cache: кэш ответов AI-функций для экономии токенов
--
-- Используется server-side (service role). RLS не нужен.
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

-- Быстрый поиск по ключу с фильтром на актуальность
create index if not exists ai_cache_key_live_idx
  on public.ai_cache (cache_key)
  where expires_at > now();

-- Для периодической очистки просроченных записей
create index if not exists ai_cache_expires_idx
  on public.ai_cache (expires_at);
