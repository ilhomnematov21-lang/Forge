# Forge: отчёт по DevOps

## Проект и результат работы

Forge — спортивное приложение на React Native/Expo с Supabase. Для практической
работы в том же репозитории реализован локальный REST API упражнений и тренировок
на Node.js 24 и SQLite. Каталог упражнений общий с мобильным приложением.
Мобильный клиент продолжает использовать Supabase; локальный API демонстрирует
сборку, тестирование, доставку образа, запуск и наблюдаемость.

Изменения объединены в main через [PR №1](https://github.com/ilhomnematov21-lang/Forge/pull/1).
Проверенная версия приложения: `94cfdaf30b0d746878f1852bf6a899d52411a51d`, версия пакета `1.0.0`.
Выполнены успешный CI, намеренно неуспешный CI и повторный успешный запуск.
Стенд также запущен на Windows с Docker Desktop; выполнены HTTP smoke и нагрузка.

## Соответствие обязательным пунктам

| Пункт | Реализация | Подтверждение |
|---|---|---|
| Git, README, отчёт | Публичный репозиторий Forge | [PR №1](https://github.com/ilhomnematov21-lang/Forge/pull/1), [README](README.md) |
| HTTP API, health, минимум два endpoint | GET /health, /exercises, /workouts; POST /workouts; DELETE /workouts/{id} | [API](api/src/app.mjs), успешный smoke в CI и на Windows |
| Автотесты и CI | 9 Node API-тестов, 113 Jest-тестов в 17 suites; push/PR | [Успешный запуск №6](https://github.com/ilhomnematov21-lang/Forge/actions/runs/49719449238) |
| Неудачный тест блокирует выпуск | container зависит от всех проверок | [Демонстрация №5](https://github.com/ilhomnematov21-lang/Forge/actions/runs/49717153013): api-test failure, container skipped |
| Статический анализ | ESLint, TypeScript, Deno check | Все соответствующие jobs успешны в запуске №6 |
| Docker и Compose | API, Prometheus, Grafana | [Dockerfile](Dockerfile), [compose.yaml](compose.yaml), container job успешен; локальный стенд работает |
| Версия и перенос образа | SHA-тег, OCI revision, сохранение/удаление/загрузка образа | [Лог container](https://github.com/ilhomnematov21-lang/Forge/actions/runs/49719449238/job/153159672937), архив forge-image |
| Метрики и Grafana | Запросы, скорость, p95, 4xx, 5xx, успешность сбора | [Мониторинг](monitoring), [скриншот Windows](docs/evidence/windows/grafana-load.webp) |
| Базовая нагрузка | 20 запросов/с, 30 с; CSV и JSON создаются скриптом | [Сценарий](api/scripts/load.mjs), [итог Windows](docs/evidence/windows/load.json) |
| Изменение → CI → образ → запуск → метрики | PR, зависимые jobs, /health с SHA | PR №1, запуск №6, health и dashboard |

## CI и условия выпуска

| Запуск | Событие | Результат |
|---|---|---|
| [№3](https://github.com/ilhomnematov21-lang/Forge/actions/runs/49715519241) | Проверка PR | Все 6 jobs успешны |
| [№4](https://github.com/ilhomnematov21-lang/Forge/actions/runs/49716316404) | Push после слияния в main | Успех |
| [№5](https://github.com/ilhomnematov21-lang/Forge/actions/runs/49717153013) | Ручной demonstrate_failure=true | Обычные 9 API-тестов прошли; отдельный намеренно неверный тест упал; container skipped |
| [№6](https://github.com/ilhomnematov21-lang/Forge/actions/runs/49719449238) | Ручной запуск без демонстрационной ошибки | Все 6 jobs успешны, включая container |

В успешном container job проверены сборка образа с SHA, save/remove/load, запуск
трёх сервисов, HTTP/CRUD, сохранность SQLite после рестарта и пересоздания контейнера,
формат метрик через promtool, нагрузка, datasource и шесть PromQL-запросов.
Скриншот Grafana получен автоматизированным Chromium/Playwright.

[Сводка с идентификаторами jobs](docs/evidence/ci/verification.json) и выдержки из логов:
[API](docs/evidence/ci/api-excerpt.txt), [Jest](docs/evidence/ci/jest-excerpt.txt),
[контейнерный стенд](docs/evidence/ci/container-excerpt.txt),
[намеренный провал](docs/evidence/ci/failure-excerpt.txt).

## Проверка на компьютере с Windows

- Дата: 16 декабря 2026 г., Europe/Moscow.
- Терминал: Git Bash / UCRT64; точная версия Windows не зафиксирована.
- Node.js на хосте: v24.16.0; Docker Engine: 29.10.1; Docker Compose: v5.8.1.
- Docker работает в режиме Linux containers, x86_64.
- API: forge-api:sha-94cfdaf; /health вернул status=ok, version=1.0.0 и полный SHA.
- Prometheus: v3.5.0; Grafana: 12.1.1. Все три сервиса запущены.
- npm run api:smoke: 59 упражнений, CRUD, health, metrics и ожидаемый 404 — успех.

[Контекст запуска](docs/evidence/windows/run-context.json),
[результат нагрузки](docs/evidence/windows/load.json).

## Нагрузочное тестирование

Сценарий: 80% GET /exercises, 15% GET /health, 5% GET /not-found с ожидаемым 404.
Темп задаётся по расписанию, одновременно допускается максимум 100 запросов,
тайм-аут одного запроса — 5 секунд. Пороги успеха: ноль неожиданных ответов,
ноль пропущенных запросов, p95 < 1000 мс.

| Показатель | Windows / Docker Desktop | GitHub Actions, запуск №6 |
|---|---:|---:|
| Заданный темп | 20 запросов/с | 20 запросов/с |
| Длительность | 30 с | 30 с |
| Выполнено запросов | 600 из 600 | 600 |
| Фактический темп | 20,03 запросов/с | См. артефакт load.json |
| Пропущено запросов | 0 | Порог проверки пройден |
| Неожиданные ответы | 0 | 0 |
| Ожидаемые 404 | 30 | 5% по сценарию |
| p50 | 6,93 мс | См. артефакт load.json |
| p95 | 18,21 мс | 1,98 мс |
| p99 | 60,84 мс | См. артефакт load.json |
| Максимальная задержка | 145,04 мс | См. артефакт load.json |
| Результат | PASS | PASS |

Windows-результат перенесён из предоставленного вывода npm run api:load.
Построчный CSV создан скриптом на компьютере в evidence/load.csv; полный набор
измерений CI находится в артефакте devops-evidence. В Git дополнительно сохранены
итоговый JSON Windows и скриншот. Это базовая проверка выбранной интенсивности,
а не определение предельной производительности.

## Наблюдаемость

![Grafana после нагрузки на Windows](docs/evidence/windows/grafana-load.webp)

На dashboard видны рост общего числа запросов, всплеск requests/s и ожидаемых
4xx; 5xx остаются на нуле. Счётчик total включает также healthcheck и smoke,
поэтому он больше 600 запросов нагрузки. Availability показывает up=1 —
успешность последнего сбора метрик, а не рассчитанный SLA за весь период.

График requests/s использует окно 1 минута. Нагрузка 20 запросов/с в течение
30 секунд может дать около 10 запросов/с на этом графике. Клиентский p95 из
load.json включает HTTP-обмен и получение ответа через Docker/WSL; панель Grafana
оценивает серверный p95 по гистограмме. Поэтому эти значения не обязаны совпадать.

## Артефакты и воспроизведение

Открыть [успешный запуск №6](https://github.com/ilhomnematov21-lang/Forge/actions/runs/49719449238),
в разделе Artifacts скачать:

- api-tests-94cfdaf... — лог тестов API;
- devops-evidence-94cfdaf... — окружение, SHA, image inspect, health, smoke,
  persistence, CSV/JSON нагрузки, логи, мониторинг и скриншот;
- forge-image-94cfdaf... — архив Docker-образа и его SHA256.

Evidence хранится 30 дней, архив образа — 7 дней с даты запуска. Сохранить до защиты.
Инструкции: [запуск и откат](docs/DEVOPS.md), [защита](docs/DEFENSE.md),
[журнал](DEVOPS_JOURNAL.md), [пять схем](INFRASTRUCTURE.md).
Ранние нативные измерения Linux сохранены в docs/evidence/native как отдельная
предварительная проверка; итоговые Windows-результаты приведены выше.

## Ограничения

API рассчитан на одного пользователя, опубликован на localhost, без авторизации.
Полный мобильный Supabase требует отсутствующего исторического schema-only baseline.
Облачные RLS/schema tests сохранены в отдельном ручном workflow и не объявляются
пройденными без запуска. Встроенный Node TypeScript-strip API экспериментальный;
версия Node в образе зафиксирована. Трассировка, централизованные логи и отправка
алертов не внедрены; публичное production-развёртывание не выполнялось.
