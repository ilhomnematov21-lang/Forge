import { Platform, Linking } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { supabase } from "./supabase";
import { logger } from "./logger";

// Ленивый импорт нативных модулей — работают только в dev build, не в Expo Go
let Pedometer:     any = null;
let HealthConnect: any = null;
let AppleHealthKit: any = null;
// eslint-disable-next-line @typescript-eslint/no-require-imports -- необязательный нативный модуль, недоступен в Expo Go
try { Pedometer = require("expo-sensors").Pedometer; } catch {}
try {
  if (Platform.OS === "android") {
    // eslint-disable-next-line @typescript-eslint/no-require-imports -- необязательный нативный модуль, недоступен в Expo Go
    HealthConnect = require("react-native-health-connect");
  } else if (Platform.OS === "ios") {
    // eslint-disable-next-line @typescript-eslint/no-require-imports -- необязательный нативный модуль, недоступен в Expo Go
    AppleHealthKit = require("react-native-health").default;
  }
} catch {}

export type MetricType = "steps" | "sleep_hours" | "heart_rate";

export interface TodayData {
  steps:      number | null;
  sleep:      number | null;
  heartRate:  number | null;
  stepSource: string;
}

const CONNECTED_KEY  = "health_connected";
const LAST_SYNC_KEY   = "health_last_sync";
const AUTO_SYNC_THROTTLE_MS = 15 * 60 * 1000; // не чаще раза в 15 минут

function todayISO() {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d.toISOString();
}
function nowISO() { return new Date().toISOString(); }

const HC_PERMS = [
  { accessType: "read" as const, recordType: "Steps" },
  { accessType: "read" as const, recordType: "HeartRate" },
  { accessType: "read" as const, recordType: "SleepSession" },
];

// interactive=false (фоновая тихая синхронизация) никогда не открывает системные
// настройки и не запрашивает разрешения — только читает данные, если доступ уже выдан.
export async function fetchHealthConnect(interactive: boolean): Promise<Partial<TodayData>> {
  if (!HealthConnect) throw new Error("Модуль react-native-health-connect не загружен");

  const status = await HealthConnect.getSdkStatus();
  if (status !== 3) {
    if (!interactive) return {};
    throw new Error(status === 2
      ? "Обнови приложение Health Connect в Google Play."
      : "Health Connect не установлен. Установи его из Google Play."
    );
  }

  await HealthConnect.initialize();

  let granted: any[] = [];
  if (typeof HealthConnect.getGrantedPermissions === "function") {
    granted = await HealthConnect.getGrantedPermissions();
  }

  const hasAll = HC_PERMS.every((p) =>
    granted.some((g: any) => g.recordType === p.recordType && g.accessType === p.accessType)
  );

  if (!hasAll) {
    if (!interactive) return {};

    try {
      await HealthConnect.requestPermission(HC_PERMS);
      if (typeof HealthConnect.getGrantedPermissions === "function") {
        granted = await HealthConnect.getGrantedPermissions();
      }
    } catch (err) {
      logger.warn("health-sync", "HealthConnect.requestPermission failed", { error: String(err) });
    }

    const stillMissing = HC_PERMS.some(
      (p) => !granted.some((g: any) => g.recordType === p.recordType && g.accessType === p.accessType)
    );
    if (stillMissing) {
      await Linking.openSettings();
      throw new Error(
        "Открылись настройки Forge — выдай разрешение\n«Физическая активность и самочувствие»,\nзатем вернись и нажми синхронизацию снова."
      );
    }
  }

  const start = todayISO();
  const end   = nowISO();

  const [stepsRes, hrRes, sleepRes] = await Promise.allSettled([
    HealthConnect.readRecords("Steps",        { timeRangeFilter: { operator: "between", startTime: start, endTime: end } }),
    HealthConnect.readRecords("HeartRate",    { timeRangeFilter: { operator: "between", startTime: start, endTime: end } }),
    HealthConnect.readRecords("SleepSession", { timeRangeFilter: { operator: "between", startTime: start, endTime: end } }),
  ]);

  const steps = stepsRes.status === "fulfilled"
    ? (stepsRes.value.records as any[]).reduce((s: number, r: any) => s + (r.count ?? 0), 0)
    : null;

  const hrRecords = hrRes.status === "fulfilled" ? (hrRes.value.records as any[]) : [];
  const heartRate = hrRecords.length > 0
    ? Math.round(hrRecords[hrRecords.length - 1].samples?.[0]?.beatsPerMinute ?? 0) || null
    : null;

  const sleepRecords = sleepRes.status === "fulfilled" ? (sleepRes.value.records as any[]) : [];
  const sleep = sleepRecords.length > 0
    ? (() => {
        const last = sleepRecords[sleepRecords.length - 1];
        const ms = new Date(last.endTime).getTime() - new Date(last.startTime).getTime();
        return Math.round(ms / 3600000 * 10) / 10;
      })()
    : null;

  return { steps: steps || null, heartRate, sleep, stepSource: "health_connect" };
}

export async function fetchAppleHealth(): Promise<Partial<TodayData>> {
  if (!AppleHealthKit) return {};
  return new Promise((resolve) => {
    const perms = {
      permissions: {
        read:  ["StepCount", "HeartRate", "SleepAnalysis"],
        write: [],
      },
    };
    AppleHealthKit.initHealthKit(perms, (err: any) => {
      if (err) { resolve({}); return; }

      const opts = { date: new Date().toISOString() };
      AppleHealthKit.getStepCount(opts, (e: any, r: any) => {
        const steps = e ? null : Math.round(r?.value ?? 0) || null;
        AppleHealthKit.getHeartRateSamples(
          { startDate: todayISO(), endDate: nowISO(), limit: 5 },
          (e2: any, samples: any[]) => {
            const heartRate = e2 || !samples?.length ? null : Math.round(samples[samples.length - 1]?.value ?? 0) || null;
            const sleepStart = new Date(); sleepStart.setDate(sleepStart.getDate() - 1); sleepStart.setHours(18, 0, 0, 0);
            AppleHealthKit.getSleepSamples(
              { startDate: sleepStart.toISOString(), endDate: nowISO(), limit: 10 },
              (e3: any, sleepData: any[]) => {
                let sleep: number | null = null;
                if (!e3 && sleepData?.length) {
                  const asleepMs = sleepData
                    .filter((s: any) => s.value !== "INBED" && s.value !== 0)
                    .reduce((acc: number, s: any) => {
                      const ms = new Date(s.endDate).getTime() - new Date(s.startDate).getTime();
                      return acc + (ms > 0 ? ms : 0);
                    }, 0);
                  if (asleepMs > 0) sleep = Math.round(asleepMs / 3600000 * 10) / 10;
                  if (!sleep) {
                    const last = sleepData[sleepData.length - 1];
                    const ms = new Date(last.endDate).getTime() - new Date(last.startDate).getTime();
                    if (ms > 0) sleep = Math.round(ms / 3600000 * 10) / 10;
                  }
                }
                resolve({ steps, heartRate, sleep, stepSource: "healthkit" });
              },
            );
          },
        );
      });
    });
  });
}

export async function fetchPedometer(): Promise<{ steps: number | null; stepSource: string }> {
  try {
    const available = await Pedometer.isAvailableAsync();
    if (!available) return { steps: null, stepSource: "manual" };
    const start = new Date(); start.setHours(0, 0, 0, 0);
    const result = await Pedometer.getStepCountAsync(start, new Date());
    return { steps: result.steps || null, stepSource: "pedometer" };
  } catch (err) {
    logger.warn("health-sync", "Pedometer read failed", { error: String(err) });
    return { steps: null, stepSource: "manual" };
  }
}

// Тянет свежие данные с устройства и пишет их в health_logs.
// interactive=false используется для тихого фонового автообновления — никогда
// не показывает алерты и не запрашивает разрешения, просто молча выходит,
// если доступ ещё не выдан.
export async function syncHealthData(interactive: boolean): Promise<Partial<TodayData> | null> {
  let fetched: Partial<TodayData> = {};

  if (Platform.OS === "android" && HealthConnect) {
    fetched = await fetchHealthConnect(interactive);
  } else if (Platform.OS === "ios" && AppleHealthKit) {
    fetched = await fetchAppleHealth();
  } else {
    fetched = await fetchPedometer();
  }

  if (!fetched.steps && !fetched.heartRate && !fetched.sleep) {
    const ped = await fetchPedometer();
    if (ped.steps) fetched = { ...fetched, ...ped };
  }

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;

  const source = fetched.stepSource ?? "pedometer";
  const inserts: { user_id: string; type: string; value: number; source: string; logged_at: string }[] = [];

  if (fetched.steps)     inserts.push({ user_id: user.id, type: "steps",       value: fetched.steps,     source, logged_at: nowISO() });
  if (fetched.heartRate) inserts.push({ user_id: user.id, type: "heart_rate",  value: fetched.heartRate, source, logged_at: nowISO() });
  if (fetched.sleep)     inserts.push({ user_id: user.id, type: "sleep_hours", value: fetched.sleep,     source, logged_at: nowISO() });

  if (inserts.length === 0) return null;

  await supabase.from("health_logs").insert(inserts);
  await AsyncStorage.setItem(CONNECTED_KEY, "1");
  await AsyncStorage.setItem(LAST_SYNC_KEY, String(Date.now()));

  return { steps: fetched.steps ?? null, heartRate: fetched.heartRate ?? null, sleep: fetched.sleep ?? null, stepSource: source };
}

// Тихое автообновление: только если раньше уже было успешное подключение
// (permissions выданы) и с прошлого раза прошло достаточно времени.
export async function autoSyncHealth(): Promise<boolean> {
  try {
    const [connected, lastSyncRaw] = await Promise.all([
      AsyncStorage.getItem(CONNECTED_KEY),
      AsyncStorage.getItem(LAST_SYNC_KEY),
    ]);
    if (connected !== "1") return false;

    const lastSync = lastSyncRaw ? parseInt(lastSyncRaw, 10) : 0;
    if (Date.now() - lastSync < AUTO_SYNC_THROTTLE_MS) return false;

    const result = await syncHealthData(false);
    return result != null;
  } catch (err) {
    logger.warn("health-sync", "autoSyncHealth failed", { error: String(err) });
    return false;
  }
}
