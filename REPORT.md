# Forge: отчёт по DevOps

## Цель и границы

Продемонстрировать путь изменения собственного проекта от Git до работающего
контейнера, нагрузки и метрик. Добавлен отдельный локальный API упражнений и
тренировок на Node.js 24/SQLite. Он использует существующий каталог Forge;
мобильный React Native/Expo клиент продолжает работать с Supabase.
Перенос мобильного клиента на этот API, облачный baseline и публичный production
не входят в выполненный объём.

## Соответствие обязательным пунктам

| Пункт | Реализация / исходный файл | Доказательство выполнения |
|---|---|---|
| Публичный Git, README, отчёт | [Репозиторий](https://github.com/ilhomnematov21-lang/Forge), [README](README.md) | История и PR |
| HTTP API, минимум два endpoint, health | [api/src/app.mjs](api/src/app.mjs) | health.json, smoke.json |
| Автотесты и CI | [Тесты API](api/test/api.test.mjs), Jest, [CI](.github/workflows/ci.yml) | Локальные тесты пройдены; удалённый CI ожидает загрузки |
| Ошибка проверки блокирует выпуск | container needs все проверки; ручной demonstrate_failure | Локальный демо-тест завершился кодом 1; красный CI-run ещё нужно выполнить |
| Статический анализ | ESLint, TypeScript, Deno check | Соответствующие jobs CI |
| Повторяемый запуск Docker/Compose | [Dockerfile](Dockerfile), [compose.yaml](compose.yaml) | Compose config проверен; запуск контейнеров ожидает Docker/CI |
| Версия и перенос образа | SHA-тег, OCI revision, save/remove/load в CI | Конфигурация готова; архив образа ещё не собран |
| Prometheus и Grafana | [monitoring](monitoring), provisioned dashboard | Проверены как нативные процессы: ссылки ниже |
| Нагрузка, сценарий и результат | [load.mjs](api/scripts/load.mjs) | load.csv, load.json, LOAD_REPORT.md |
| Change → CI → image → run → metrics | Зависимости jobs и /health SHA | Actions run, evidence/commit.txt, health.json |

## Проверки и доказательства

Локально проверены TypeScript, ESLint, 9 тестов API и 113 Jest-тестов мобильной
логики (17 suites, с исходным --forceExit). Проверка выполнена также из чистого
Git worktree, без зависимости от оставшихся файлов сборки.

API, Prometheus 3.5.0 и Grafana 12.1.1 были реально запущены **как отдельные Linux
процессы, без Docker**. Проверены HTTP/CRUD, сохранность SQLite после рестарта
процесса, promtool, сбор метрик, datasource и все шесть PromQL-запросов.
Получен настоящий скриншот Grafana. Для нативного запуска временно заменены адреса
сети Compose на localhost; шаблоны dashboard и запросы использованы из репозитория.

| Локальное доказательство | Результат |
|---|---|
| [Тесты API](docs/evidence/native/api-tests.txt) | 9 passed |
| [Jest](docs/evidence/native/jest.txt) | 113 passed, 17 suites |
| [ESLint](docs/evidence/native/lint.txt), [TypeScript](docs/evidence/native/typecheck.txt) | Команды завершились успешно |
| [HTTP smoke](docs/evidence/native/smoke.json), [health](docs/evidence/native/health.json) | 59 упражнений, CRUD, health и metrics |
| [Сохранение SQLite](docs/evidence/native/persistence.json) | Запись пережила рестарт процесса API |
| [Нагрузка](docs/evidence/native/LOAD_REPORT.md), [CSV](docs/evidence/native/load.csv), [JSON](docs/evidence/native/load.json) | 600 запросов, 20 запросов/с, 30 с; 0 неожиданных ошибок; p95 ≈ 3,01 мс |
| [Мониторинг](docs/evidence/native/monitoring.json), [dashboard](docs/evidence/native/dashboard.json) | 6 запросов дают числовые данные, datasource OK |
| [Compose config](docs/evidence/native/compose-config.txt) | YAML/интерполяция валидны; это не запуск Docker |
| [Намеренный локальный провал](docs/evidence/native/intentional-failure-local.txt) | Демо-тест дал exit 1; обычный набор его не включает |
| [Режим выполнения и SHA](docs/evidence/native/execution-mode.json) | Точный проверенный коммит; явно указано, что Docker/публикации не было |

![Grafana при реальном нативном запуске](docs/evidence/native/grafana.png)

GitHub-подключение вернуло 403 `Resource not accessible by integration` на создание
ветки и запись. Удалённый репозиторий не изменён; подготовлены Git bundle, патч и
архив исходников. Docker Engine в среде отсутствует. Поэтому **образ, Compose-запуск,
успешный CI и блокировка выпуска красным CI пока не подтверждены**.

После загрузки ветки по инструкции из архива открыть PR и дождаться успешного
`container`. Затем выполнить ручной run с `demonstrate_failure=true` и обычный run
с выключенным флажком. Сохранить прямые ссылки на эти реальные запуски и их
артефакты в этом разделе. Ссылок на ещё не выполненные запуски здесь нет.

## Какие доказательства дополнительно сохранит CI

- `environment.txt`, `commit.txt`: точное окружение и ревизия runner.
- `api-tests.txt`: проверки нового API.
- `health.json`, `smoke.json`: HTTP, общий каталог, создание/чтение/удаление.
- `persistence.json`: запись пережила рестарт контейнера и затем удалена.
- `image-inspect.json`, `image-sha256.txt`: версия и контрольная сумма архива.
- `compose-ps.txt`, `runtime-user.txt`, `compose.log`: сервисы, пользователь, логи.
- `metrics.prom`: формат Prometheus проверен promtool.
- `load.csv`, `load.json`, `LOAD_REPORT.md`: реальные измерения нагрузки.
- `monitoring.json`, `dashboard.json`, `grafana.png`: работающий мониторинг.

Скачать артефакты можно внизу страницы Actions run после входа в GitHub.
Evidence хранится 30 дней, архив образа — 7 дней; сохранить до защиты заранее.

## Документация для воспроизведения и защиты

- [Подробная инструкция](docs/DEVOPS.md)
- [Объяснение и план защиты](docs/DEFENSE.md)
- [Журнал по шаблону](DEVOPS_JOURNAL.md)
- [Пять схем инфраструктуры](INFRASTRUCTURE.md)

## Ограничения

Локальный API для одного пользователя, без авторизации, порты только localhost.
Облачные Supabase RLS/schema tests сохранены в отдельном ручном workflow и не
объявляются пройденными без запуска. Миграциям полного мобильного backend не хватает
исторического baseline. Встроенный Node TypeScript-strip API экспериментальный;
runtime зафиксирован. Централизованные логи, трассировка и алерты не внедрены.
