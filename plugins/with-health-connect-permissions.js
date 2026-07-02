const { withAndroidManifest } = require("@expo/config-plugins");

const HC_PERMISSIONS = [
  "android.permission.health.READ_STEPS",
  "android.permission.health.READ_HEART_RATE",
  "android.permission.health.READ_SLEEP",
  "android.permission.health.READ_TOTAL_CALORIES_BURNED",
];

module.exports = (config) =>
  withAndroidManifest(config, (c) => {
    const manifest = c.modResults.manifest;
    if (!Array.isArray(manifest["uses-permission"])) {
      manifest["uses-permission"] = [];
    }
    for (const name of HC_PERMISSIONS) {
      if (!manifest["uses-permission"].find((p) => p && p.$ && p.$["android:name"] === name)) {
        manifest["uses-permission"].push({ $: { "android:name": name } });
      }
    }
    return c;
  });
