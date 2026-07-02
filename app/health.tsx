import { useState, useCallback } from "react";
import {
  View, Text, ScrollView, TouchableOpacity,
  ActivityIndicator, Platform, Modal,
  TextInput, KeyboardAvoidingView,
} from "react-native";
import { Alert } from "../components/ForgeAlert";
import { Stack, useFocusEffect } from "expo-router";
import { Footprints, Heartbeat, Moon, ArrowsClockwise, Broadcast } from "phosphor-react-native";
import { useSettings } from "../lib/settings-context";
import { supabase } from "../lib/supabase";

function MetricIcon({ type, color, size = 26 }: { type: string; color: string; size?: number }) {
  const props = { size, color, weight: "light" as const };
  switch (type) {
    case "steps":       return <Footprints {...props} />;
    case "heart_rate":  return <Heartbeat  {...props} />;
    case "sleep_hours": return <Moon       {...props} />;
    default:            return <Heartbeat  {...props} />;
  }
}

// Ленивый импорт нативных модулей — работают только в dev build, не в Expo Go
let Pedometer:     any = null;
let HealthConnect: any = null;
let AppleHealthKit: any = null;
try { Pedometer = require("expo-sensors").Pedometer; } catch {}
try {
  if (Platform.OS === "android") {
    HealthConnect = require("react-native-health-connect");
  } else if (Platform.OS === "ios") {
    AppleHealthKit = require("react-native-health").default;
  }
} catch {}

// ─── Types ───────────────────────────────────────────────────────────────────
type MetricType = "steps" | "sleep_hours" | "heart_rate";

interface HealthLog {
  type:      MetricType;
  value:     number;
  source:    string;
  logged_at: string;
}

interface TodayData {
  steps:      number | null;
  sleep:      number | null;
  heartRate:  number | null;
  stepSource: string;
}

// ─── Helpers ─────────────────────────────────────────────────────────────────
function todayISO() {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d.toISOString();
}
function nowISO() { return new Date().toISOString(); }

async function fetchHealthConnect(): Promise<Partial<TodayData>> {
  if (!HealthConnect) return {};
  try {
    // getSdkStatus() is safe even when Health Connect is not installed.
    // requestPermission() without this check throws ActivityNotFoundException
    // natively on Android 12/13 if Health Connect app isn't present — crashing the app.
    if (typeof HealthConnect.getSdkStatus === "function") {
      const status = await HealthConnect.getSdkStatus();
      // SdkAvailabilityStatus.SDK_AVAILABLE = 1
      if (status !== 1) {
        Alert.alert("HC Debug", `getSdkStatus = ${status} (ожидается 1 = доступно)`);
        return {};
      }
    }

    const initialized = await HealthConnect.initialize();
    if (!initialized) {
      Alert.alert("HC Debug", "initialize() вернул false");
      return {};
    }

    const permResult = await HealthConnect.requestPermission([
      { accessType: "read", recordType: "Steps" },
      { accessType: "read", recordType: "HeartRate" },
      { accessType: "read", recordType: "SleepSession" },
    ]);
    Alert.alert("HC Debug", `requestPermission: ${JSON.stringify(permResult ?? "undefined")}`);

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
  } catch (e) {
    throw e; // let syncHealth show the real error
  }
}

async function fetchAppleHealth(): Promise<Partial<TodayData>> {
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
            resolve({ steps, heartRate, stepSource: "healthkit" });
          },
        );
      });
    });
  });
}

async function fetchPedometer(): Promise<{ steps: number | null; stepSource: string }> {
  try {
    const available = await Pedometer.isAvailableAsync();
    if (!available) return { steps: null, stepSource: "manual" };
    const start = new Date(); start.setHours(0, 0, 0, 0);
    const result = await Pedometer.getStepCountAsync(start, new Date());
    return { steps: result.steps || null, stepSource: "pedometer" };
  } catch {
    return { steps: null, stepSource: "manual" };
  }
}

// ─── Main screen ─────────────────────────────────────────────────────────────
export default function HealthScreen() {
  const { colors: S, lang } = useSettings();
  const ru = lang === "ru";

  const [data,       setData]       = useState<TodayData>({ steps: null, sleep: null, heartRate: null, stepSource: "manual" });
  const [loading,    setLoading]    = useState(true);
  const [syncing,    setSyncing]    = useState(false);
  const [editType,   setEditType]   = useState<MetricType | null>(null);
  const [editValue,  setEditValue]  = useState("");
  const [history,    setHistory]    = useState<HealthLog[]>([]);

  async function loadFromDB() {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data: rows } = await (supabase as any)
        .from("health_logs")
        .select("type,value,source,logged_at")
        .eq("user_id", user.id)
        .gte("logged_at", todayISO())
        .order("logged_at", { ascending: false });

      const logs = (rows ?? []) as HealthLog[];
      setHistory(logs);

      const get = (t: MetricType) => logs.find(l => l.type === t);
      setData(prev => ({
        steps:      get("steps")?.value       ?? prev.steps,
        sleep:      get("sleep_hours")?.value ?? prev.sleep,
        heartRate:  get("heart_rate")?.value  ?? prev.heartRate,
        stepSource: get("steps")?.source      ?? prev.stepSource,
      }));
    } catch {
      // Table may not exist yet or network unavailable
    }
  }

  async function syncHealth(silent = false) {
    setSyncing(true);
    try {
      let fetched: Partial<TodayData> = {};

      if (Platform.OS === "android" && HealthConnect) {
        fetched = await fetchHealthConnect();
      } else if (Platform.OS === "ios" && AppleHealthKit) {
        fetched = await fetchAppleHealth();
      } else {
        fetched = await fetchPedometer();
      }

      if (!fetched.steps && !fetched.heartRate && !fetched.sleep) {
        // Fallback to pedometer
        const ped = await fetchPedometer();
        if (ped.steps) fetched = { ...fetched, ...ped };
      }

      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const source = fetched.stepSource ?? "pedometer";
      const inserts: any[] = [];

      if (fetched.steps)     inserts.push({ user_id: user.id, type: "steps",       value: fetched.steps,     source,    logged_at: nowISO() });
      if (fetched.heartRate) inserts.push({ user_id: user.id, type: "heart_rate",  value: fetched.heartRate, source,    logged_at: nowISO() });
      if (fetched.sleep)     inserts.push({ user_id: user.id, type: "sleep_hours", value: fetched.sleep,     source,    logged_at: nowISO() });

      if (inserts.length > 0) {
        await (supabase as any).from("health_logs").insert(inserts);
        setData(prev => ({
          steps:      fetched.steps      ?? prev.steps,
          heartRate:  fetched.heartRate  ?? prev.heartRate,
          sleep:      fetched.sleep      ?? prev.sleep,
          stepSource: source,
        }));
        if (!silent) Alert.alert(ru ? "Синхронизировано ✓" : "Synced ✓", ru ? "Данные обновлены" : "Data updated");
      } else {
        if (!silent) Alert.alert(
          ru ? "Нет данных" : "No data",
          ru
            ? "Не удалось получить данные. Возможно нужно разрешение в настройках телефона."
            : "Could not read data. You may need to grant permissions in phone settings.",
        );
      }
    } catch (e: any) {
      Alert.alert(ru ? "Ошибка" : "Error", e.message);
    } finally {
      setSyncing(false);
    }
  }

  async function saveManual() {
    const val = parseFloat(editValue.replace(",", "."));
    if (!editType || isNaN(val) || val <= 0) return;

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    await (supabase as any).from("health_logs").insert({
      user_id:   user.id,
      type:      editType,
      value:     val,
      source:    "manual",
      logged_at: nowISO(),
    });

    setData(prev => ({
      ...prev,
      steps:     editType === "steps"       ? val : prev.steps,
      sleep:     editType === "sleep_hours" ? val : prev.sleep,
      heartRate: editType === "heart_rate"  ? val : prev.heartRate,
    }));
    setEditType(null);
    setEditValue("");
  }

  useFocusEffect(useCallback(() => {
    setLoading(true);
    loadFromDB().catch(() => {}).finally(() => setLoading(false));
  }, []));

  const METRICS = [
    {
      type:     "steps"       as MetricType,
      label:    ru ? "Шаги" : "Steps",
      value:    data.steps,
      unit:     ru ? "шаг" : "steps",
      color:    S.green,
      goal:     10000,
      editHint: ru ? "Введи кол-во шагов" : "Enter step count",
    },
    {
      type:     "heart_rate"  as MetricType,
      label:    ru ? "Пульс" : "Heart Rate",
      value:    data.heartRate,
      unit:     ru ? "уд/мин" : "bpm",
      color:    S.red,
      goal:     null,
      editHint: ru ? "Пульс в покое (уд/мин)" : "Resting heart rate (bpm)",
    },
    {
      type:     "sleep_hours" as MetricType,
      label:    ru ? "Сон" : "Sleep",
      value:    data.sleep,
      unit:     ru ? "ч" : "h",
      color:    S.blue,
      goal:     8,
      editHint: ru ? "Часов сна (напр. 7.5)" : "Sleep hours (e.g. 7.5)",
    },
  ];

  const syncLabel = Platform.OS === "android"
    ? "Google Health Connect"
    : Platform.OS === "ios"
    ? "Apple Health"
    : "Pedometer";

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: S.bg }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <Stack.Screen options={{
        title:            ru ? "Здоровье" : "Health",
        headerShown:      true,
        headerStyle:      { backgroundColor: S.bg },
        headerTintColor:  S.text,
        headerTitleStyle: { fontWeight: "800" },
        headerRight: () => (
          <TouchableOpacity onPress={() => syncHealth(false)} disabled={syncing} style={{ marginRight: 16 }}>
            {syncing
              ? <ActivityIndicator size="small" color={S.accent} />
              : <ArrowsClockwise size={20} color={S.text} weight="light" />}
          </TouchableOpacity>
        ),
      }} />

      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 48 }}>

        {/* Source label */}
        <TouchableOpacity
          onPress={() => syncHealth(false)}
          disabled={syncing}
          style={{
            backgroundColor: S.card,
            borderRadius: 16, borderWidth: 1,
            borderColor: S.border,
            paddingHorizontal: 16, paddingVertical: 12, marginBottom: 16,
            flexDirection: "row", alignItems: "center", gap: 10,
          }}
        >
          <Broadcast size={16} color={S.muted} weight="light" />
          <Text style={{ color: S.muted, fontSize: 13, flex: 1 }}>
            {syncing ? (ru ? "Получение данных..." : "Fetching data...") : `${syncLabel} · ${ru ? "обновлено сейчас" : "updated now"}`}
          </Text>
          {syncing && <ActivityIndicator size="small" color={S.accent} />}
          <Text style={{ color: S.muted, fontSize: 18 }}>→</Text>
        </TouchableOpacity>

        {/* Metric cards */}
        {loading ? (
          <ActivityIndicator color={S.accent} style={{ marginTop: 40 }} />
        ) : (
          <View style={{ gap: 12 }}>
            {METRICS.map(m => {
              const pct = m.goal && m.value ? Math.min(m.value / m.goal, 1) : 0;
              return (
                <TouchableOpacity
                  key={m.type}
                  onPress={() => { setEditType(m.type); setEditValue(m.value != null ? String(m.value) : ""); }}
                  activeOpacity={0.8}
                  style={{ backgroundColor: S.card, borderRadius: 20, borderWidth: 1, borderColor: S.border, padding: 18 }}
                >
                  <View style={{ flexDirection: "row", alignItems: "center", gap: 14, marginBottom: m.goal ? 12 : 0 }}>
                    <View style={{ width: 48, height: 48, borderRadius: 16, backgroundColor: m.color + "22", alignItems: "center", justifyContent: "center" }}>
                      <MetricIcon type={m.type} color={m.color} size={26} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={{ color: S.muted, fontSize: 12, fontWeight: "600" }}>{m.label}</Text>
                      <View style={{ flexDirection: "row", alignItems: "baseline", gap: 4, marginTop: 2 }}>
                        <Text style={{ color: m.value != null ? m.color : S.muted, fontWeight: "800", fontSize: 28, fontVariant: ["tabular-nums"] }}>
                          {m.value != null ? m.value : "—"}
                        </Text>
                        <Text style={{ color: m.color, fontSize: 13 }}>{m.unit}</Text>
                      </View>
                    </View>
                    {m.goal && m.value != null && (
                      <Text style={{ color: m.value >= m.goal ? S.green : S.muted, fontSize: 12 }}>
                        {m.value >= m.goal ? "✓" : `/ ${m.goal}`}
                      </Text>
                    )}
                    <View style={{ backgroundColor: S.card2, borderRadius: 8, paddingHorizontal: 8, paddingVertical: 4, borderWidth: 1, borderColor: S.border }}>
                      <Text style={{ color: S.muted, fontSize: 10 }}>{ru ? "✏️ изм." : "✏️ edit"}</Text>
                    </View>
                  </View>

                  {m.goal != null && (
                    <View style={{ backgroundColor: S.border, borderRadius: 4, height: 5, overflow: "hidden" }}>
                      <View style={{ height: 5, borderRadius: 4, backgroundColor: m.color, width: `${pct * 100}%` }} />
                    </View>
                  )}
                </TouchableOpacity>
              );
            })}
          </View>
        )}

        {/* Recent history */}
        {history.length > 0 && (
          <View style={{ marginTop: 24 }}>
            <Text style={{ color: S.muted, fontSize: 11, fontWeight: "700", letterSpacing: 1, textTransform: "uppercase", marginBottom: 10 }}>
              {ru ? "Сегодня" : "Today"}
            </Text>
            <View style={{ backgroundColor: S.card, borderRadius: 20, borderWidth: 1, borderColor: S.border, overflow: "hidden" }}>
              {history.slice(0, 6).map((log, i) => {
                const meta = METRICS.find(m => m.type === log.type);
                return (
                  <View
                    key={i}
                    style={{ flexDirection: "row", alignItems: "center", paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: i < Math.min(history.length, 6) - 1 ? 1 : 0, borderColor: S.border, gap: 12 }}
                  >
                    <MetricIcon type={log.type} color={meta?.color ?? S.accent} size={18} />
                    <Text style={{ color: S.text, flex: 1, fontSize: 14 }}>{meta?.label ?? log.type}</Text>
                    <Text style={{ color: meta?.color ?? S.accent, fontWeight: "700", fontSize: 15, fontVariant: ["tabular-nums"] }}>
                      {log.value} {meta?.unit}
                    </Text>
                    <Text style={{ color: S.muted, fontSize: 11 }}>
                      {new Date(log.logged_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                    </Text>
                  </View>
                );
              })}
            </View>
          </View>
        )}
      </ScrollView>

      {/* Manual entry modal */}
      <Modal visible={!!editType} transparent animationType="slide" onRequestClose={() => setEditType(null)}>
        <TouchableOpacity style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.6)", justifyContent: "flex-end" }} activeOpacity={1} onPress={() => setEditType(null)}>
          <TouchableOpacity activeOpacity={1}>
            <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined}>
              <View style={{ backgroundColor: S.card, borderTopLeftRadius: 28, borderTopRightRadius: 28, borderTopWidth: 1, borderColor: S.border, padding: 24, paddingBottom: 40 }}>
                <View style={{ width: 36, height: 4, backgroundColor: S.border, borderRadius: 2, alignSelf: "center", marginBottom: 20 }} />
                <Text style={{ color: S.text, fontSize: 18, fontWeight: "800", marginBottom: 6 }}>
                  {METRICS.find(m => m.type === editType)?.label}
                </Text>
                <Text style={{ color: S.muted, fontSize: 13, marginBottom: 16 }}>
                  {METRICS.find(m => m.type === editType)?.editHint}
                </Text>
                <TextInput
                  style={{ backgroundColor: S.card2, borderWidth: 1, borderColor: S.border, borderRadius: 16, paddingHorizontal: 16, paddingVertical: 14, fontSize: 20, fontWeight: "700", color: S.text, textAlign: "center", fontVariant: ["tabular-nums"] }}
                  keyboardType="decimal-pad"
                  value={editValue}
                  onChangeText={setEditValue}
                  autoFocus
                />
                <TouchableOpacity
                  onPress={saveManual}
                  style={{ backgroundColor: "#C7A86C", borderRadius: 16, paddingVertical: 15, alignItems: "center", marginTop: 16 }}
                >
                  <Text style={{ color: "#0D3A35", fontWeight: "800", fontSize: 16 }}>{ru ? "Сохранить" : "Save"}</Text>
                </TouchableOpacity>
              </View>
            </KeyboardAvoidingView>
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>
    </KeyboardAvoidingView>
  );
}
