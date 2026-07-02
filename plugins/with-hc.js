const { withDangerousMod } = require("@expo/config-plugins");
const path = require("path");
const fs = require("fs");

const HC_PERMISSIONS = [
  "android.permission.health.READ_STEPS",
  "android.permission.health.READ_HEART_RATE",
  "android.permission.health.READ_SLEEP",
  "android.permission.health.READ_TOTAL_CALORIES_BURNED",
];

module.exports = (config) =>
  withDangerousMod(config, [
    "android",
    async (c) => {
      const manifestPath = path.join(
        c.modRequest.platformProjectRoot,
        "app/src/main/AndroidManifest.xml"
      );

      let xml = fs.readFileSync(manifestPath, "utf-8");

      for (const perm of HC_PERMISSIONS) {
        if (!xml.includes(`"${perm}"`)) {
          xml = xml.replace(
            /(<manifest[^>]*>)/,
            `$1\n    <uses-permission android:name="${perm}" />`
          );
        }
      }

      fs.writeFileSync(manifestPath, xml, "utf-8");
      return c;
    },
  ]);
