module.exports = {
  preset: "jest-expo",
  testPathIgnorePatterns: ["/node_modules/", "/.expo/", "/android/", "/ios/", "/supabase/tests/integration/", "/api/"],
  setupFiles: ["./jest.setup.js"],
  // Покрытие считаем только по lib/ и hooks/ — единственным директориям с
  // тестами сейчас (app/ и components/ не покрыты вовсе, поэтому глобальный
  // порог по всему репозиторию был бы недостижим). Пороги выставлены чуть
  // ниже фактического покрытия на момент введения (см. аудит, п. 11) — это
  // страховка от регрессий, а не целевой показатель.
  collectCoverageFrom: ["lib/**/*.{ts,tsx}", "hooks/**/*.{ts,tsx}"],
  coverageThreshold: {
    global: {
      statements: 29,
      branches:   24,
      functions:  30,
      lines:      30,
    },
  },
};
