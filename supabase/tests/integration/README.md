# RLS / RPC интеграционные тесты

`rpc-rls.integration.test.ts` гоняется против **живого** Supabase-проекта
(не локального Docker-стека — часть базовых таблиц не входит в
`supabase/migrations`, так что `supabase test db` дал бы неполную схему).
Проверяет:

- RLS-изоляцию (`workouts`): пользователь A не видит тренировки пользователя B.
- Идемпотентность `finish_workout` — повторный вызов с теми же client-generated ID не создаёт дубликатов и не падает.
- `finish_workout` отклоняет `p_workout.user_id`, не совпадающий с вызывающим.
- `check_and_increment_ai_usage` недоступна напрямую authenticated-роли (permission denied, `42501`) — регресс-тест на миграцию `20260722020000_revoke_execute_from_public.sql`.

## Разовая настройка

1. В Supabase Dashboard → Authentication → Users → **Add user** создайте
   два постоянных тестовых аккаунта (email + пароль, "Auto Confirm User" = on),
   например `qa-user-a@<ваш-домен>` / `qa-user-b@<ваш-домен>`.
   Отдельные аккаунты, не боевые пользователи — тесты пишут/удаляют тестовые
   тренировки от их имени.
2. Добавьте в GitHub → Settings → Secrets and variables → Actions:
   - **Secrets**: `SUPABASE_TEST_USER_A_EMAIL`, `SUPABASE_TEST_USER_A_PASSWORD`,
     `SUPABASE_TEST_USER_B_EMAIL`, `SUPABASE_TEST_USER_B_PASSWORD`
   - **Variables** (не секрет — публичные значения из `.env.local`):
     `EXPO_PUBLIC_SUPABASE_URL`, `EXPO_PUBLIC_SUPABASE_ANON_KEY`

## Локальный прогон

```
EXPO_PUBLIC_SUPABASE_URL=... EXPO_PUBLIC_SUPABASE_ANON_KEY=... \
SUPABASE_TEST_USER_A_EMAIL=... SUPABASE_TEST_USER_A_PASSWORD=... \
SUPABASE_TEST_USER_B_EMAIL=... SUPABASE_TEST_USER_B_PASSWORD=... \
npm run test:integration
```

Без этих переменных весь набор помечается `skipped` (не падает) — так что
обычный `npm test` и локальная разработка без тестовых аккаунтов не ломаются.
