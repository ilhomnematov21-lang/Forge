-- meal_plans: разрешаем несколько сохранённых недельных меню на пользователя
-- (до 3, лимит контролируется на клиенте) с переключением между вкладками.
--
-- Раньше был unique(user_id) — один план перезаписывал другой. Теперь это
-- обычная таблица строк на пользователя, is_active отмечает, какая вкладка
-- открыта по умолчанию при заходе на экран.

alter table public.meal_plans drop constraint if exists meal_plans_user_id_key;

alter table public.meal_plans
  add column if not exists label      text        not null default 'Неделя 1',
  add column if not exists is_active  boolean     not null default true,
  add column if not exists created_at timestamptz not null default now();

-- Только один активный план на пользователя одновременно
create unique index if not exists meal_plans_one_active_per_user
  on public.meal_plans(user_id) where (is_active);
