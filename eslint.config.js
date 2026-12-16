// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require("eslint-config-expo/flat");

module.exports = defineConfig([
  expoConfig,
  {
    ignores: ["dist/*", "supabase/functions/**", "api/dist/**", "evidence/**", "coverage/**", ".cache/**", "data/**"],
  },
  {
    // eslint-config-expo bundles react-hooks' React Compiler-oriented rules
    // (refs/purity/set-state-in-effect/immutability). This project does not
    // enable the Compiler babel plugin (see babel.config.js), so these fire
    // as blanket errors against long-standing, correct Animated/ref patterns
    // rather than catching real bugs. Downgraded to off until the Compiler
    // is actually adopted.
    rules: {
      "react-hooks/refs": "off",
      "react-hooks/purity": "off",
      "react-hooks/set-state-in-effect": "off",
      "react-hooks/immutability": "off",
      "react-hooks/incompatible-library": "off",
    },
  },
]);
