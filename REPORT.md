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
| Автотесты и CI | [Тесты API](api/test/api.test.mjs), Jest, [CI](.github/workflows/ci.yml) | API test artifact и logs |
| Ошибка проверки блокирует выпуск | container needs все проверки | Красный демонстрационный run и исправление |
| Статический анализ | ESLint, TypeScript, Deno check | Соответствующие jobs CI |
| Повторяемый запуск Docker/Compose | [Dockerfile](Dockerfile), [compose.yaml](compose.yaml) | compose-ps.txt, smoke.json |
| Версия и перенос образа | SHA-тег, OCI revision, save/remove/load | image-inspect.json, image-sha256.txt, архив образа |
| Prometheus и Grafana | [monitoring](monitoring), provisioned dashboard | monitoring.json, dashboard.json, grafana.png |
| Нагрузка, сценарий и результат | [load.mjs](api/scripts/load.mjs) | load.csv, load.json, LOAD_REPORT.md |
| Change → CI → image → run → metrics | Зависимости jobs и /health SHA | Actions run, evidence/commit.txt, health.json |

## Проверки и доказательства

Локально проверены TypeScript, ESLint, 9 тестов API и 113 Jest-тестов мобильной
логики (17 suites). Локальный Docker недоступен; до завершения container job
нельзя считать Docker/Grafana/нагрузку подтверждёнными.

Ссылки на успешный и намеренно неуспешный Actions run добавляются после реального
выполнения; исходный workflow сохраняет evidence даже при ошибке.

## Как прочитать evidence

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
