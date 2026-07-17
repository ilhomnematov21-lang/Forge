const { withDangerousMod, withMainActivity } = require("@expo/config-plugins");
const path = require("path");
const fs = require("fs");

const HC_PERMISSIONS = [
  "android.permission.health.READ_STEPS",
  "android.permission.health.READ_HEART_RATE",
  "android.permission.health.READ_SLEEP",
  "android.permission.health.READ_TOTAL_CALORIES_BURNED",
];

const withHCManifest = (config) =>
  withDangerousMod(config, [
    "android",
    async (c) => {
      const manifestPath = path.join(
        c.modRequest.platformProjectRoot,
        "app/src/main/AndroidManifest.xml"
      );

      let xml = fs.readFileSync(manifestPath, "utf-8");

      // 1. Health permissions
      for (const perm of HC_PERMISSIONS) {
        if (!xml.includes(`"${perm}"`)) {
          xml = xml.replace(
            /(<manifest[^>]*>)/,
            `$1\n    <uses-permission android:name="${perm}" />`
          );
        }
      }

      // 2. Health Connect package in <queries>
      if (!xml.includes("com.google.android.apps.healthdata")) {
        xml = xml.replace(
          "<queries>",
          '<queries>\n        <package android:name="com.google.android.apps.healthdata" />'
        );
      }

      // 3. activity-alias с VIEW_PERMISSION_USAGE — без него requestPermission возвращает []
      //    и диалог "Физическая активность и самочувствие" никогда не появляется
      if (!xml.includes("ViewPermissionUsageActivity")) {
        xml = xml.replace(
          "</application>",
          `    <activity-alias
        android:name="ViewPermissionUsageActivity"
        android:exported="true"
        android:targetActivity=".MainActivity"
        android:permission="android.permission.START_VIEW_PERMISSION_USAGE">
        <intent-filter>
            <action android:name="android.intent.action.VIEW_PERMISSION_USAGE"/>
            <category android:name="android.intent.category.HEALTH_PERMISSIONS"/>
        </intent-filter>
    </activity-alias>
  </application>`
        );
      }

      fs.writeFileSync(manifestPath, xml, "utf-8");
      return c;
    },
  ]);

const withHCDelegate = (config) =>
  withMainActivity(config, (mod) => {
    let contents = mod.modResults.contents;

    if (!contents.includes("HealthConnectPermissionDelegate")) {
      contents = contents.replace(
        "import expo.modules.ReactActivityDelegateWrapper",
        "import expo.modules.ReactActivityDelegateWrapper\nimport dev.matinzd.healthconnect.permissions.HealthConnectPermissionDelegate"
      );
    }
    // Всегда ставим вызов ДО super.onCreate — launcher должен регистрироваться до RESUMED
    if (!contents.includes("setPermissionDelegate(this)\n    super.onCreate")) {
      contents = contents
        .replace("HealthConnectPermissionDelegate.setPermissionDelegate(this)\n    super.onCreate(null)", "super.onCreate(null)")
        .replace("super.onCreate(null)\n    HealthConnectPermissionDelegate.setPermissionDelegate(this)", "super.onCreate(null)")
        .replace("super.onCreate(null)", "HealthConnectPermissionDelegate.setPermissionDelegate(this)\n    super.onCreate(null)");
    }
    mod.modResults.contents = contents;

    return mod;
  });

module.exports = (config) => withHCDelegate(withHCManifest(config));
