// Отдельный конфиг для интеграционных тестов (supabase/tests/integration/**).
// Гоняются НЕ через `npm test` — требуют сеть и реальный проект Supabase
// (см. supabase/tests/integration/README.md). Отдельный конфиг, а не часть
// jest.config.js, чтобы обычный `npm test`/coverage-gate оставался быстрым и
// offline, а падение сети не блокировало основной прогон тестов.
module.exports = {
  preset: "jest-expo",
  testEnvironment: "node",
  testMatch: ["**/supabase/tests/integration/**/*.integration.test.ts"],
  setupFiles: ["./jest.setup.js"],
  testTimeout: 30000,
};
