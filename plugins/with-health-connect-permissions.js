const { withAndroidManifest } = require("@expo/config-plugins");

// react-native-health-connect v3 plugin only adds the intent-filter for the
// permissions rationale, but does NOT add <uses-permission> or <queries>.
// Without those, Health Connect never lists the app in its permissions screen,
// and requestPermission() crashes on Android 12/13.
module.exports = function withHealthConnectPermissions(config) {
  return withAndroidManifest(config, (config) => {
    const manifest = config.modResults.manifest;

    // 1. <uses-permission> for each Health Connect data type
    if (!manifest["uses-permission"]) manifest["uses-permission"] = [];
    const healthPerms = [
      "android.permission.health.READ_STEPS",
      "android.permission.health.READ_HEART_RATE",
      "android.permission.health.READ_SLEEP",
      "android.permission.health.READ_TOTAL_CALORIES_BURNED",
    ];
    for (const perm of healthPerms) {
      const exists = manifest["uses-permission"].some(
        (p) => p.$?.["android:name"] === perm
      );
      if (!exists) {
        manifest["uses-permission"].push({ $: { "android:name": perm } });
      }
    }

    // 2. <queries> so Android lets the app discover Health Connect
    if (!manifest.queries) manifest.queries = [];
    const hcPackage = "com.google.android.apps.healthdata";
    const hasQuery = manifest.queries.some((q) =>
      q.package?.some((p) => p.$?.["android:name"] === hcPackage)
    );
    if (!hasQuery) {
      manifest.queries.push({
        package: [{ $: { "android:name": hcPackage } }],
        intent: [
          {
            action: [
              {
                $: {
                  "android:name":
                    "androidx.health.ACTION_SHOW_PERMISSIONS_RATIONALE",
                },
              },
            ],
          },
        ],
      });
    }

    return config;
  });
};
