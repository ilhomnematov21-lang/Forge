import { useState, useCallback, useEffect } from "react";
import {
  View, Text, ScrollView, TouchableOpacity,
  ActivityIndicator, Platform, Modal,
  TextInput, KeyboardAvoidingView, AppState,
} from "react-native";
import { Alert } from "../components/ForgeAlert";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Stack, useFocusEffect } from "expo-router";
import { Footprints, Heartbeat, Moon, ArrowsClockwise, Broadcast } from "phosphor-react-native";
import { useSettings } from "../lib/settings-context";
import { supabase } from "../lib/supabase";
import { logger } from "../lib/logger";
import { syncHealthData, autoSyncHealth } from "../lib/health-sync";

function MetricIcon({ type, color, size = 26 }: { type: string; color: string; size?: number }) {
  const props = { size, color, weight: "light" as const };
  switch (type) {
    case "steps":       return <Footprints {...props} />;
    case "heart_rate":  return <Heartbeat  {...props} />;
    case "sleep_hours": return <Moon       {...props} />;
    default:            return <Heartbeat  {...props} />;
  }
}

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

// ─── Main screen ─────────────────────────────────────────────────────────────
export default function HealthScreen() {
  const { colors: S, lang } = useSettings();
  const ru = lang === "ru";

  const [data,             setData]             = useState<TodayData>({ steps: null, sleep: null, heartRate: null, stepSource: "manual" });
  const [loading,          setLoading]          = useState(true);
  const [syncing,          setSyncing]          = useState(false);
  const [editType,         setEditType]         = useState<MetricType | null>(null);
  const [editValue,        setEditValue]        = useState("");
  const [history,          setHistory]          = useState<HealthLog[]>([]);
  const [showConnectModal, setShowConnectModal] = useState(false);

  async function loadFromDB() {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data: rows } = await supabase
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
    } catch (err) {
      // Table may not exist yet or network unavailable
      logger.warn("health", "loadFromDB failed", { error: String(err) });
    }
  }

  async function syncHealth(silent = false) {
    setSyncing(true);
    try {
      const fetched = await syncHealthData(true);

      if (fetched) {
        setData(prev => ({
          steps:      fetched.steps      ?? prev.steps,
          heartRate:  fetched.heartRate  ?? prev.heartRate,
          sleep:      fetched.sleep      ?? prev.sleep,
          stepSource: fetched.stepSource ?? prev.stepSource,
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
      logger.warn("health", "syncHealth failed", { error: e?.message ?? String(e) });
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

    await supabase.from("health_logs").insert({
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

  useEffect(() => {
    AsyncStorage.getItem("health_permission_asked").then((v) => {
      if (!v) setShowConnectModal(true);
    });
  }, []);

  async function handleConnect() {
    await AsyncStorage.setItem("health_permission_asked", "1");
    setShowConnectModal(false);

    // 152-ФЗ ст. 10: данные о здоровье — специальная категория, фиксируем
    // отдельное согласие независимо от общего consent_at при регистрации.
    const { data: { user } } = await supabase.auth.getUser();
    if (user) {
      await supabase.from("profiles").update({ health_consent_at: new Date().toISOString() }).eq("id", user.id);
    }

    await syncHealth(false);
  }

  useFocusEffect(useCallback(() => {
    setLoading(true);
    loadFromDB().catch(() => {}).finally(() => setLoading(false));
    // Тихая автосинхронизация — подтягивает свежие данные с устройства без
    // похода в настройки, если раньше уже было успешное подключение
    autoSyncHealth().then((synced) => { if (synced) loadFromDB().catch(() => {}); });
  }, []));

  // Автосинхронизация при возврате приложения на передний план
  useEffect(() => {
    const sub = AppState.addEventListener("change", (state) => {
      if (state === "active") {
        autoSyncHealth().then((synced) => { if (synced) loadFromDB().catch(() => {}); });
      }
    });
    return () => sub.remove();
  }, []);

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
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: S.bg }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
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

      {/* ── Connect Health permission modal ── */}
      <Modal visible={showConnectModal} transparent animationType="slide" onRequestClose={() => setShowConnectModal(false)}>
        <View style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.72)", justifyContent: "flex-end" }}>
          <View style={{ backgroundColor: S.card, borderTopLeftRadius: 32, borderTopRightRadius: 32, borderTopWidth: 1, borderColor: S.border, padding: 28, paddingBottom: 44 }}>
            <View style={{ width: 36, height: 4, backgroundColor: S.border, borderRadius: 2, alignSelf: "center", marginBottom: 24 }} />

            {/* Icon + title */}
            <View style={{ alignItems: "center", marginBottom: 22 }}>
              <View style={{ width: 68, height: 68, borderRadius: 22, backgroundColor: S.green + "22", borderWidth: 1, borderColor: S.green + "44", alignItems: "center", justifyContent: "center", marginBottom: 14 }}>
                <Heartbeat size={34} color={S.green} weight="light" />
              </View>
              <Text style={{ fontFamily: "Newsreader_400Regular", fontSize: 22, color: S.text, textAlign: "center", marginBottom: 8 }}>
                {Platform.OS === "ios"
                  ? (ru ? "Подключить Apple Health" : "Connect Apple Health")
                  : (ru ? "Подключить Health Connect" : "Connect Health Connect")}
              </Text>
              <Text style={{ fontFamily: "HankenGrotesk_400Regular", fontSize: 13, color: S.muted, textAlign: "center", lineHeight: 20, maxWidth: 300 }}>
                {ru
                  ? "Forge будет читать шаги, пульс и сон, чтобы автоматически отслеживать твою активность. Эти данные относятся к специальной категории персональных данных. Согласны?"
                  : "Forge will read your steps, heart rate and sleep to automatically track your activity. This data belongs to a special category of personal data. Do you agree?"}
              </Text>
            </View>

            {/* Data list */}
            <View style={{ backgroundColor: S.card2, borderRadius: 18, borderWidth: 1, borderColor: S.border, overflow: "hidden", marginBottom: 22 }}>
              {[
                { icon: <Footprints size={20} color={S.green} weight="light" />, color: S.green, label: ru ? "Шаги" : "Steps", desc: ru ? "Ежедневное количество шагов" : "Daily step count" },
                { icon: <Heartbeat  size={20} color={S.red}   weight="light" />, color: S.red,   label: ru ? "Пульс" : "Heart Rate", desc: ru ? "Частота сердечного ритма" : "Heart rate measurements" },
                { icon: <Moon       size={20} color={S.blue}  weight="light" />, color: S.blue,  label: ru ? "Сон"   : "Sleep", desc: ru ? "Продолжительность сна" : "Sleep duration" },
              ].map((item, i) => (
                <View key={i} style={{ flexDirection: "row", alignItems: "center", gap: 14, paddingHorizontal: 16, paddingVertical: 14, borderBottomWidth: i < 2 ? 1 : 0, borderColor: S.border }}>
                  <View style={{ width: 40, height: 40, borderRadius: 12, backgroundColor: item.color + "18", alignItems: "center", justifyContent: "center" }}>
                    {item.icon}
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontFamily: "HankenGrotesk_600SemiBold", fontSize: 14, color: S.text }}>{item.label}</Text>
                    <Text style={{ fontFamily: "HankenGrotesk_400Regular", fontSize: 12, color: S.muted, marginTop: 2 }}>{item.desc}</Text>
                  </View>
                  <Text style={{ color: S.green, fontSize: 16 }}>✓</Text>
                </View>
              ))}
            </View>

            {/* Buttons */}
            <TouchableOpacity
              onPress={handleConnect}
              disabled={syncing}
              style={{ backgroundColor: "#C7A86C", borderRadius: 16, height: 52, alignItems: "center", justifyContent: "center", flexDirection: "row", gap: 8 }}
            >
              {syncing
                ? <ActivityIndicator size="small" color="#0D3A35" />
                : <Text style={{ fontFamily: "HankenGrotesk_600SemiBold", fontSize: 16, color: "#0D3A35" }}>
                    {ru ? "Подключить" : "Connect"}
                  </Text>}
            </TouchableOpacity>

            <TouchableOpacity
              onPress={async () => { await AsyncStorage.setItem("health_permission_asked", "1"); setShowConnectModal(false); }}
              style={{ alignItems: "center", marginTop: 14, paddingVertical: 6 }}
            >
              <Text style={{ fontFamily: "HankenGrotesk_400Regular", fontSize: 13, color: S.muted }}>
                {ru ? "Не сейчас" : "Not now"}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Manual entry modal */}
      <Modal visible={!!editType} transparent animationType="slide" onRequestClose={() => setEditType(null)}>
        <TouchableOpacity style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.6)", justifyContent: "flex-end" }} activeOpacity={1} onPress={() => setEditType(null)}>
          <TouchableOpacity activeOpacity={1}>
            <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"}>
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
