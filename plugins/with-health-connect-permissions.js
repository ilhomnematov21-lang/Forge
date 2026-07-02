const { withAndroidManifest, AndroidConfig } = require("@expo/config-plugins");

const HC_PERMISSIONS = [
  "android.permission.health.READ_STEPS",
  "android.permission.health.READ_HEART_RATE",
  "android.permission.health.READ_SLEEP",
  "android.permission.health.READ_TOTAL_CALORIES_BURNED",
];

module.exports = (config) =>
  withAndroidManifest(config, (c) => {
    // Use the official helper — takes full modResults, not just manifest
    for (const permission of HC_PERMISSIONS) {
      c.modResults = AndroidConfig.Permissions.addPermission(
        c.modResults,
        permission
      );
    }

    // Add <queries> so Android allows discovering Health Connect
    const manifest = c.modResults.manifest;
    if (!Array.isArray(manifest.queries)) manifest.queries = [];
    const hcPkg = "com.google.android.apps.healthdata";
    const already = manifest.queries.some((q) =>
      Array.isArray(q.package) &&
      q.package.some((p) => p.$?.["android:name"] === hcPkg)
    );
    if (!already) {
      manifest.queries.push({
        package: [{ $: { "android:name": hcPkg } }],
        intent: [
          {
            action: [
              { $: { "android:name": "androidx.health.ACTION_SHOW_PERMISSIONS_RATIONALE" } },
            ],
          },
        ],
      });
    }

    return c;
  });
