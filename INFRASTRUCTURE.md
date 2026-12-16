# Инфраструктура Forge

Пять схем адаптированы к реальному учебному стенду. Мобильное приложение отдельно
работает с Supabase; показанный API использует общий каталог упражнений и локальную
SQLite. CI не обращается к личным данным или платным AI-функциям.

## 1. Основной поток разработки

```mermaid
flowchart TB
  DEV["Разработчик"] -->|"Коммит / PR"| GIT["GitHub: Forge"]
  GIT --> CI["GitHub Actions: проверки"]
  CI -->|"Все проверки успешны"| BUILD["Docker build: SHA"]
  BUILD --> ART["Архив образа в Actions"]
  ART -->|"docker image load"| RUN["Docker Compose"]
  RUN --> API["Forge REST API"]
```

Хранилище артефактов — GitHub Actions artifacts. Docker Hub не используется;
переносимость образа проверяется через save/load.

## 2. Данные и артефакты

```mermaid
flowchart TB
  SRC["Исходники + каталог упражнений"] --> CHECK["Тесты и анализ"]
  CHECK --> TEST["Результаты проверок"]
  CHECK --> IMAGE["Образ с OCI revision"]
  IMAGE --> ARCHIVE["Архив + SHA256"]
  ARCHIVE --> DEPLOY["Compose up"]
  CFG["Compose + monitoring config"] --> DEPLOY
  DEPLOY --> API["HTTP API"]
  API --> DB[("SQLite: том workouts")]
  API --> RESULTS["Smoke + нагрузка + evidence"]
```

Параметры запуска: VCS_REF и IMAGE_TAG. Пароль Grafana генерируется внутри её тома.
Секреты Supabase и OpenRouter не попадают в образ или Compose.

## 3. Версия и условия выпуска

```mermaid
flowchart TB
  CHANGE["Изменение кода"] --> CHECK{"Тесты / анализ пройдены?"}
  CHECK -->|"Нет"| FIX["Ошибка в Actions → исправление"]
  FIX --> CHANGE
  CHECK -->|"Да"| BUILD["Образ sha-коммита"]
  BUILD --> LOAD["Save / remove / load"]
  LOAD --> RUN["Compose + smoke + нагрузка"]
  RUN --> PASS{"Все проверки стенда успешны?"}
  PASS -->|"Нет"| FIX
  PASS -->|"Да"| ART["Артефакты успешного запуска"]
  ART --> REVIEW["Проверка PR и ручное решение о слиянии"]
```

Здесь нет автоматического деплоя на production. Сборка контейнера зависит от всех
основных проверок через `needs`. Неудачный тест блокирует этот этап.

## 4. Наблюдаемость и обратная связь

```mermaid
flowchart TB
  API["Forge API"] -->|"JSON stdout"| LOG["docker compose logs"]
  API -->|"/metrics: scrape 5s"| PROM["Prometheus"]
  PROM --> GRAF["Grafana: 6 панелей"]
  API -->|"HTTP ответы"| LOAD["Нагрузочный сценарий"]
  LOAD --> REPORT["CSV + p95 + ошибки"]
  GRAF --> REVIEW["Разработчик анализирует отклонение"]
  LOG --> REVIEW
  REPORT --> REVIEW
  REVIEW --> FIX["Исправление и новый PR"]
```

Трассировка, централизованный сбор логов и отправка алертов здесь не внедрены.
Доступность на dashboard означает успешный сбор `/metrics`; `/health` проверяет БД.

## 5. Разработка и сопровождение

```mermaid
flowchart TB
  subgraph DEV["1. Разработка"]
    CODE["Код + API-тесты"] --> PR["GitHub PR"]
  end
  subgraph DELIVERY["2. Проверки и доставка"]
    CI["TS / ESLint / Jest / Deno / API"] --> IMAGE["Версия образа + архив"]
  end
  subgraph RUN["3. Эксплуатация"]
    COMPOSE["Compose"] --> API["API + SQLite-том"]
  end
  subgraph OBS["4. Проверка работы"]
    PROM["Prometheus → Grafana"] --> EVIDENCE["Метрики + нагрузка + скриншот"]
  end
  PR --> CI
  IMAGE --> COMPOSE
  API --> PROM
  EVIDENCE --> CODE
```
