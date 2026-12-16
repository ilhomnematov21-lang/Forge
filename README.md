# Forge

A fitness and nutrition tracking app built with React Native (Expo) and Supabase, with AI-powered coaching, recipe generation, and meal planning.

> 🇷🇺 Русскоязычная версия — см. [раздел ниже](#русский).

## DevOps: локальный запуск для практической работы

Требуется Docker Engine с Docker Compose v2 (на Windows — Docker Desktop и Git Bash).

```bash
git clone https://github.com/ilhomnematov21-lang/Forge.git
cd Forge
VCS_REF=$(git rev-parse HEAD) IMAGE_TAG=sha-$(git rev-parse --short HEAD) docker compose up -d --build --wait
curl http://localhost:8080/health
curl http://localhost:8080/exercises
```

Сервисы: API `http://localhost:8080`, Prometheus `http://localhost:9090`, Grafana `http://localhost:3000`.
В Grafana логин `admin`; случайный пароль создаётся в её томе при первом старте:

```bash
MSYS_NO_PATHCONV=1 docker compose exec -T grafana cat /var/lib/grafana/admin-password
```

Dashboard: **Dashboards → Forge → Forge API Overview**.
Остановка без удаления тренировок: `docker compose down`.

Это отдельный локальный HTTP-сервис Forge: он использует настоящий каталог из
`lib/exercise-data.ts`, хранит тренировочные записи в SQLite и демонстрирует CI/CD.
Мобильный клиент пока продолжает обращаться к Supabase. Его авторизация, AI,
питание и синхронизация здоровья в локальный стенд не входят.
Стенд рассчитан на одного пользователя, API без авторизации доступен только на localhost.
Не публикуйте его в интернете без добавления авторизации и TLS.

- [Отчёт и доказательства](REPORT.md)
- [Подробный запуск, API, нагрузка, версии и откат](docs/DEVOPS.md)
- [Что показывать и говорить на защите](docs/DEFENSE.md)
- [Журнал проверок](DEVOPS_JOURNAL.md)
- [Пять схем инфраструктуры](INFRASTRUCTURE.md)

Ниже — исходное мобильное приложение и его настройка.

## Screenshots

| Workout | Nutrition | AI Coach | Progress |
| --- | --- | --- | --- |
| <img src="docs/screenshots/workout.png" width="220" /> | <img src="docs/screenshots/nutrition.png" width="220" /> | <img src="docs/screenshots/ai-coach.png" width="220" /> | <img src="docs/screenshots/progress.png" width="220" /> |

## Features

- **Workout tracking** — session-based logging (sets/reps/weight), rest timer, automatic PR detection, achievements, templates, and a generator that builds a workout from your equipment/focus/duration.
- **Structured training programs** — multi-day programs with per-day progress tracking.
- **Nutrition logging** — barcode scanner (Open Food Facts), manual food search/log, per-meal breakdown.
- **AI Chef** — turns a photo or a list of ingredients into a recipe (OpenRouter/Qwen), localized to the app's language.
- **AI Meal Plan** — generates a full multi-day meal plan against a calorie/goal target, with per-day and per-meal regeneration; plans are saved per user.
- **AI Coach** — streaming chat assistant with markdown rendering and persisted conversation history.
- **Health integration** — Apple Health / Android Health Connect / pedometer fallback, with quiet background auto-sync.
- **Progress tracking** — body measurements and progress photos with charts.
- **Bilingual UI** (Russian / English) with light/dark themes.
- **152-ФЗ consent tracking** for Russian data-protection compliance.

## Tech stack

- [React Native](https://reactnative.dev/) 0.85 + [Expo](https://expo.dev/) SDK 56, [expo-router](https://docs.expo.dev/router/introduction/) for file-based navigation
- TypeScript
- [Supabase](https://supabase.com/) — Postgres, Auth, Storage, and Deno-based Edge Functions
- [TanStack Query](https://tanstack.com/query) with AsyncStorage persistence and offline-first mutations
- [OpenRouter](https://openrouter.ai/) (Qwen models) for the AI Coach / AI Chef / AI Meal Plan features
- Jest + React Native Testing Library
- GitHub Actions CI (typecheck, lint, test, Deno check)

## Project structure

```
app/                  # expo-router screens (file-based routing)
  (auth)/              # login, register
  (tabs)/              # main tab navigator: workout, nutrition, progress, profile, recipes
  workout/, nutrition/, onboarding/, profile/, progress/
components/           # shared UI components
providers/            # app-level providers (auth/session gate, etc.)
services/             # app-level services (query client, notifications)
hooks/                # React Query hooks + business-logic hooks
lib/                  # framework-agnostic business logic, tested with Jest
types/                # hand-written Supabase Database types
supabase/
  migrations/          # SQL changes for the historical Supabase schema
  functions/            # Deno Edge Functions (ai-coach, ai-chef, ai-meal-plan, delete-account)
```

## Getting started

### Prerequisites

- Node.js 24+
- A [Supabase](https://supabase.com/) project (the free tier is enough)
- [Supabase CLI](https://supabase.com/docs/guides/cli) — for pushing migrations and deploying Edge Functions
- Xcode (iOS) and/or Android Studio (Android) — this app uses native modules (Health Connect / Apple Health) that require a **development build**; it cannot run inside plain Expo Go.
- [Deno](https://deno.com/) (optional, only needed to typecheck the Edge Functions locally the same way CI does)

### 1. Clone and install

```bash
git clone https://github.com/ilhomnematov21-lang/Forge.git
cd Forge
npm install
```

### 2. Configure environment variables

```bash
cp .env.example .env.local
```

Fill in `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_ANON_KEY` from your Supabase project's dashboard (**Project Settings → API**). These are safe to ship in the client bundle — access is controlled by Row Level Security, not by keeping them secret.

### 3. Set up the database

The tracked migrations extend the historical cloud schema. The original base tables (including profiles, workouts and exercises) predate migration tracking, so these files alone cannot create a fresh Supabase database. Use an existing development project with the base schema or obtain a sanitized schema-only baseline before migrating a new cloud project. The local DevOps API above has its own complete SQLite initialization and does not require this step. For an existing compatible development project:

```bash
supabase link --project-ref <your-project-ref>
supabase db push
```

On a project with the base schema already restored, these migrations update RLS policies, tracked tables and RPC functions such as `finish_workout` and `check_and_increment_ai_usage`. They do not reconstruct the missing historical base tables.

### 4. Deploy the Edge Functions

```bash
supabase secrets set OPENROUTER_API_KEY=<your-key>
supabase functions deploy ai-coach ai-chef ai-meal-plan delete-account
```

`SUPABASE_URL`, `SUPABASE_ANON_KEY`, and `SUPABASE_SERVICE_ROLE_KEY` are provided automatically by the Supabase runtime — don't set them yourself. See the comments in `.env.example` for the full list of required/optional Edge Function secrets (model names, temperature, etc.).

### 5. Run the app

Because of the native health modules, build a dev client instead of using Expo Go:

```bash
npx expo run:android
# or
npx expo run:ios
```

Once a dev-client build is installed on your device/simulator, subsequent runs can just use:

```bash
npm start
```

## npm scripts

| Script | Description |
| --- | --- |
| `npm start` | Start the Metro bundler (requires an existing dev-client build) |
| `npm run android` | Build and run the Android dev client |
| `npm run ios` | Build and run the iOS dev client |
| `npm run web` | Run the web build |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run lint` | ESLint |
| `npm test` | Run the Jest test suite once |
| `npm run test:watch` | Run Jest in watch mode |

## Testing & CI

Business logic in `lib/` and `hooks/` is covered by Jest unit tests. On every push and pull request to `main`, GitHub Actions (`.github/workflows/ci.yml`) runs:

- `npm run typecheck`
- `npm run lint`
- `npm test -- --ci`
- `deno check` over every file in `supabase/functions/`
- local API tests, then Docker image save/load, Compose, restart persistence, load, Prometheus/Grafana checks and a dashboard screenshot

Live Supabase schema drift and RLS integration tests are preserved in the separate manually triggered `Supabase live checks (manual)` workflow. It requires all declared cloud variables/secrets and dedicated test accounts; it does not report a green result by silently skipping missing credentials. See `supabase/tests/integration/README.md`.

## License

All rights reserved — see [LICENSE](./LICENSE). This source is published for viewing purposes only (portfolio/code-sample reference); no permission is granted to copy, modify, distribute, or otherwise use it without prior written permission from the copyright holder.

---

## Русский

**Forge** — приложение для трекинга тренировок и питания на React Native (Expo) + Supabase, с AI-функциями: коуч-чат, генерация рецептов по фото/ингредиентам и генерация плана питания.

**Возможности**: трекинг тренировок (подходы/повторы/вес, таймер отдыха, автоопределение PR, достижения, шаблоны, генератор тренировок), структурированные программы, дневник питания со сканером штрих-кодов, AI-шеф (фото/текст → рецепт), AI-план питания с регенерацией по дню/приёму пищи, AI-коуч со стримингом и сохранением истории переписки, синхронизация с Apple Health / Health Connect, трекинг прогресса (замеры, фото), билингвальный интерфейс (RU/EN), тёмная/светлая тема, учёт согласий по 152-ФЗ.

**Стек**: React Native 0.85 + Expo SDK 56 (expo-router), TypeScript, Supabase (Postgres/Auth/Storage/Edge Functions на Deno), TanStack Query с офлайн-персистентностью, OpenRouter (Qwen) для AI-функций, Jest для тестов, GitHub Actions для CI.

**Мобильное приложение**: нужен отдельный Supabase-проект с базовой схемой.
Исторические миграции в репозитории не создают все исходные таблицы с нуля.
Для практической работы используйте локальный Docker-стенд выше.

**Запуск мобильного клиента**:

```bash
git clone https://github.com/ilhomnematov21-lang/Forge.git
cd Forge
npm install
cp .env.example .env.local   # заполнить EXPO_PUBLIC_SUPABASE_URL и EXPO_PUBLIC_SUPABASE_ANON_KEY
supabase link --project-ref <your-project-ref>
supabase db push             # только для проекта с уже восстановленной базовой схемой
supabase secrets set OPENROUTER_API_KEY=<ключ>
supabase functions deploy ai-coach ai-chef ai-meal-plan delete-account
npx expo run:android         # или npx expo run:ios — нужен dev-client, Expo Go не подходит
```

Полные инструкции, структура проекта и описание npm-скриптов — в англоязычной части README выше.

**Лицензия**: все права защищены, см. [LICENSE](./LICENSE). Код опубликован только для ознакомления (портфолио/пример кода) — использование, копирование, изменение или распространение без письменного разрешения правообладателя не допускается.
