import { useState, useCallback } from "react";
import { View, Text, ScrollView, TouchableOpacity, Image, Modal, TextInput, KeyboardAvoidingView, Platform } from "react-native";
import { Alert } from "../../components/ForgeAlert";
import type { BodyMeasurement } from "../../types/database";
import { router, useFocusEffect } from "expo-router";
import {
  PencilSimple, Heart, ArrowSquareOut, Gear, SignOut, Trash, Barbell, ForkKnife, Drop, Fire, Scales, Ruler,
  ChartBar, CalendarCheck,
} from "phosphor-react-native";
import { AnimatedPressable } from "../../components/AnimatedIcon";
import { supabase } from "../../lib/supabase";
import { useSettings } from "../../lib/settings-context";
import {
  requestNotificationPermissions,
  scheduleWorkoutReminder, cancelWorkoutReminder,
  scheduleMealReminder,   cancelMealReminder,
  scheduleWaterReminder,  cancelWaterReminder,
  scheduleWeeklySummary,  cancelWeeklySummary,
  scheduleProgramReminder, cancelProgramReminder,
} from "../../lib/notifications";
import type { Profile } from "../../types/database";

// ─── Toggle switch ────────────────────────────────────────────────────────────
function Toggle({ value, onToggle, color, S }: { value: boolean; onToggle: () => void; color?: string; S: any }) {
  const c = color ?? S.accent;
  return (
    <TouchableOpacity onPress={onToggle} activeOpacity={0.8}
      style={{ width: 42, height: 24, borderRadius: 12, backgroundColor: value ? c : S.card2, borderWidth: 1, borderColor: value ? c : S.border, justifyContent: "center", paddingHorizontal: 2 }}>
      <View style={{ width: 18, height: 18, borderRadius: 8, backgroundColor: value ? "#0D3A35" : S.muted, alignSelf: value ? "flex-end" : "flex-start" }} />
    </TouchableOpacity>
  );
}

// ─── Day-of-week helpers ──────────────────────────────────────────────────────
const DAY_ORDER    = [1, 2, 3, 4, 5, 6, 0];
const DAY_LABELS_RU = ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"];
const DAY_LABELS_EN = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"];

// ─── Notification row ─────────────────────────────────────────────────────────
function NotifRow({ icon, label, enabled, hour, color, days, lang, onToggle, onDec, onInc, onDayToggle, S }: {
  icon: React.ReactNode; label: string; enabled: boolean; hour: number; color: string;
  days: number[]; lang: "ru" | "en";
  onToggle: () => void; onDec: () => void; onInc: () => void;
  onDayToggle: (day: number) => void; S: any;
}) {
  const dayLabels = lang === "ru" ? DAY_LABELS_RU : DAY_LABELS_EN;
  return (
    <View style={{ paddingTop: 13, paddingBottom: enabled ? 13 : 13, paddingHorizontal: 16 }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
        <View style={{ width: 28, alignItems: "center" }}>{icon}</View>
        <Text style={{ fontFamily: "HankenGrotesk_500Medium", fontSize: 14, color: S.text, flex: 1 }}>{label}</Text>
        {enabled && (
          <View style={{ flexDirection: "row", alignItems: "center", gap: 6, marginRight: 8 }}>
            <TouchableOpacity onPress={onDec} style={{ width: 28, height: 28, borderRadius: 8, backgroundColor: S.border, borderWidth: 1, borderColor: S.border, alignItems: "center", justifyContent: "center" }}>
              <Text style={{ color: S.text, fontSize: 14, lineHeight: 18 }}>−</Text>
            </TouchableOpacity>
            <Text style={{ fontFamily: "HankenGrotesk_500Medium", fontSize: 13, color, width: 46, textAlign: "center", fontVariant: ["tabular-nums"] }}>
              {String(hour).padStart(2, "0")}:00
            </Text>
            <TouchableOpacity onPress={onInc} style={{ width: 28, height: 28, borderRadius: 8, backgroundColor: S.border, borderWidth: 1, borderColor: S.border, alignItems: "center", justifyContent: "center" }}>
              <Text style={{ color: S.text, fontSize: 14, lineHeight: 18 }}>+</Text>
            </TouchableOpacity>
          </View>
        )}
        <Toggle value={enabled} onToggle={onToggle} color={color} S={S} />
      </View>
      {enabled && (
        <View style={{ flexDirection: "row", gap: 5, marginTop: 10, marginLeft: 38 }}>
          {DAY_ORDER.map((day, i) => {
            const active = days.includes(day);
            return (
              <TouchableOpacity key={day} onPress={() => onDayToggle(day)}
                style={{ flex: 1, paddingVertical: 5, borderRadius: 8, backgroundColor: active ? color + "22" : "transparent", borderWidth: 1, borderColor: active ? color : S.border, alignItems: "center" }}>
                <Text style={{ fontFamily: "HankenGrotesk_600SemiBold", fontSize: 10, color: active ? color : S.muted }}>
                  {dayLabels[i]}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      )}
    </View>
  );
}

// ─── Settings action row ──────────────────────────────────────────────────────
function SettingsRow({ icon, label, onPress, color, S }: { icon: React.ReactNode; label: string; onPress: () => void; color?: string; S: any }) {
  return (
    <TouchableOpacity activeOpacity={0.85} onPress={onPress}
      style={{ flexDirection: "row", alignItems: "center", gap: 14, paddingHorizontal: 16, paddingVertical: 15, borderBottomWidth: 1, borderColor: S.border }}>
      <View style={{ width: 36, height: 36, borderRadius: 12, backgroundColor: "rgba(199,168,108,0.1)", borderWidth: 1, borderColor: "rgba(199,168,108,0.12)", alignItems: "center", justifyContent: "center" }}>
        {icon}
      </View>
      <Text style={{ fontFamily: "HankenGrotesk_500Medium", fontSize: 14, color: color ?? S.text, flex: 1 }}>{label}</Text>
      <Text style={{ color: S.muted, fontSize: 16 }}>›</Text>
    </TouchableOpacity>
  );
}

// ─── Simple notif row (no day picker) ────────────────────────────────────────
function SimpleNotifRow({ icon, label, enabled, hour, color, onToggle, onDec, onInc, showHour = true, S }: {
  icon: React.ReactNode; label: string; enabled: boolean; hour?: number; color: string;
  showHour?: boolean; onToggle: () => void; onDec?: () => void; onInc?: () => void; S: any;
}) {
  return (
    <View style={{ paddingVertical: 13, paddingHorizontal: 16 }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
        <View style={{ width: 28, alignItems: "center" }}>{icon}</View>
        <Text style={{ fontFamily: "HankenGrotesk_500Medium", fontSize: 14, color: S.text, flex: 1 }}>{label}</Text>
        {enabled && showHour && hour !== undefined && (
          <View style={{ flexDirection: "row", alignItems: "center", gap: 6, marginRight: 8 }}>
            <TouchableOpacity onPress={onDec} style={{ width: 28, height: 28, borderRadius: 8, backgroundColor: S.border, alignItems: "center", justifyContent: "center" }}>
              <Text style={{ color: S.text, fontSize: 14, fontWeight: "600" }}>−</Text>
            </TouchableOpacity>
            <Text style={{ fontFamily: "HankenGrotesk_600SemiBold", fontSize: 14, color: S.text, width: 40, textAlign: "center" }}>{String(hour).padStart(2,"0")}:00</Text>
            <TouchableOpacity onPress={onInc} style={{ width: 28, height: 28, borderRadius: 8, backgroundColor: S.border, alignItems: "center", justifyContent: "center" }}>
              <Text style={{ color: S.text, fontSize: 14, fontWeight: "600" }}>+</Text>
            </TouchableOpacity>
          </View>
        )}
        <Toggle value={enabled} onToggle={onToggle} color={color} S={S} />
      </View>
    </View>
  );
}

// ─── Main screen ──────────────────────────────────────────────────────────────
export default function ProfileScreen() {
  const {
    colors: S, t, lang,
    notificationsEnabled, workoutReminderHour, mealReminderHour,
    setNotificationsEnabled, setWorkoutReminderHour, setMealReminderHour,
    waterReminderEnabled, waterReminderHour,
    setWaterReminderEnabled, setWaterReminderHour,
    mealNotifEnabled, setMealNotifEnabled,
    workoutDays, setWorkoutDays,
    mealDays,    setMealDays,
    waterDays,   setWaterDays,
  } = useSettings();

  const [weeklySummaryEnabled,    setWeeklySummaryEnabled]    = useState(false);
  const [programReminderEnabled,  setProgramReminderEnabled]  = useState(false);
  const [programReminderHour,     setProgramReminderHour]     = useState(10);
  const [profile,     setProfile]     = useState<Profile | null>(null);
  const [email,       setEmail]       = useState("");
  const [waterMl,     setWaterMl]     = useState(0);
  const [measurement, setMeasurement] = useState<BodyMeasurement | null>(null);
  const [measModal,   setMeasModal]   = useState(false);
  const [measSaving,  setMeasSaving]  = useState(false);
  const [mChest,    setMChest]    = useState("");
  const [mWaist,    setMWaist]    = useState("");
  const [mHips,     setMHips]     = useState("");
  const [mArms,     setMArms]     = useState("");
  const [mForearms, setMForearms] = useState("");
  const [mLegs,     setMLegs]     = useState("");
  const [mCalves,   setMCalves]   = useState("");

  const ru = lang === "ru";

  function ageLabel(age: number): string {
    if (!ru) return age === 1 ? "year" : "years";
    const mod100 = age % 100; const mod10 = age % 10;
    if (mod100 >= 11 && mod100 <= 14) return "лет";
    if (mod10 === 1) return "год";
    if (mod10 >= 2 && mod10 <= 4) return "года";
    return "лет";
  }

  const GOAL_CONFIG: Record<string, { label: string; icon: React.ReactNode; color: string }> = {
    lose_weight: { label: ru ? "Похудение"         : "Weight Loss",  icon: <Fire size={14} color={S.orange} weight="fill" />, color: S.orange },
    gain_muscle: { label: ru ? "Набор мышц"        : "Muscle Gain",  icon: <Barbell size={14} color={S.accent} weight="light" />, color: S.accent },
    maintain:    { label: ru ? "Поддержание формы" : "Stay Fit",     icon: <Scales size={14} color={S.green} weight="light" />, color: S.green  },
  };

  function openMeasModal(m: BodyMeasurement | null) {
    setMChest(m?.chest_cm?.toString() ?? ""); setMWaist(m?.waist_cm?.toString() ?? "");
    setMHips(m?.hips_cm?.toString() ?? ""); setMArms(m?.arms_cm?.toString() ?? "");
    setMForearms(m?.forearms_cm?.toString() ?? ""); setMLegs(m?.legs_cm?.toString() ?? "");
    setMCalves(m?.calves_cm?.toString() ?? "");
    setMeasModal(true);
  }

  async function saveMeasurement() {
    setMeasSaving(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      const row = { user_id: user.id, logged_at: new Date().toISOString(),
        chest_cm: mChest ? parseFloat(mChest) : null, waist_cm: mWaist ? parseFloat(mWaist) : null,
        hips_cm: mHips ? parseFloat(mHips) : null, arms_cm: mArms ? parseFloat(mArms) : null,
        forearms_cm: mForearms ? parseFloat(mForearms) : null, legs_cm: mLegs ? parseFloat(mLegs) : null,
        calves_cm: mCalves ? parseFloat(mCalves) : null,
      };
      const { data, error } = await (supabase as any).from("body_measurements").insert(row).select().single();
      if (error) { Alert.alert(ru ? "Ошибка" : "Error", error.message); return; }
      setMeasurement(data as BodyMeasurement);
      setMeasModal(false);
    } finally { setMeasSaving(false); }
  }

  useFocusEffect(useCallback(() => {
    (async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      setEmail(user.email ?? "");
      const todayStart = new Date(); todayStart.setHours(0, 0, 0, 0);
      const [profileRes, waterRes, measRes] = await Promise.all([
        (supabase as any).from("profiles").select("*").eq("id", user.id).single(),
        (supabase as any).from("water_logs").select("amount_ml").eq("user_id", user.id).gte("logged_at", todayStart.toISOString()),
        (supabase as any).from("body_measurements").select("*").eq("user_id", user.id).order("logged_at", { ascending: false }).limit(1).maybeSingle(),
      ]);
      if (profileRes.data) setProfile(profileRes.data as any);
      setWaterMl(((waterRes.data ?? []) as any[]).reduce((s: number, l: any) => s + (l.amount_ml ?? 0), 0));
      if (measRes.data) setMeasurement(measRes.data as BodyMeasurement);
    })();
  }, []));

  async function askPermission(): Promise<boolean> {
    const granted = await requestNotificationPermissions();
    if (!granted) Alert.alert(ru ? "Нет доступа" : "No permission", ru ? "Разреши уведомления в настройках." : "Enable notifications in settings.");
    return granted;
  }
  async function handleToggleWorkout() {
    if (notificationsEnabled) { await cancelWorkoutReminder(); setNotificationsEnabled(false); }
    else { if (!await askPermission()) return; await scheduleWorkoutReminder(workoutReminderHour, workoutDays); setNotificationsEnabled(true); }
  }
  async function handleToggleMeal() {
    if (mealNotifEnabled) { await cancelMealReminder(); setMealNotifEnabled(false); }
    else { if (!await askPermission()) return; await scheduleMealReminder(mealReminderHour, mealDays); setMealNotifEnabled(true); }
  }
  async function handleToggleWater() {
    if (waterReminderEnabled) { await cancelWaterReminder(); setWaterReminderEnabled(false); }
    else { if (!await askPermission()) return; await scheduleWaterReminder(waterReminderHour, waterDays); setWaterReminderEnabled(true); }
  }
  async function changeWorkoutHour(d: number) { const h = (workoutReminderHour + d + 24) % 24; setWorkoutReminderHour(h); if (notificationsEnabled) await scheduleWorkoutReminder(h, workoutDays); }
  async function changeMealHour(d: number) { const h = (mealReminderHour + d + 24) % 24; setMealReminderHour(h); if (mealNotifEnabled) await scheduleMealReminder(h, mealDays); }
  async function changeWaterHour(d: number) { const h = (waterReminderHour + d + 24) % 24; setWaterReminderHour(h); if (waterReminderEnabled) await scheduleWaterReminder(h, waterDays); }
  async function toggleWorkoutDay(day: number) { const next = workoutDays.includes(day) ? workoutDays.filter(d => d !== day) : [...workoutDays, day]; setWorkoutDays(next); if (notificationsEnabled) await scheduleWorkoutReminder(workoutReminderHour, next); }
  async function toggleMealDay(day: number) { const next = mealDays.includes(day) ? mealDays.filter(d => d !== day) : [...mealDays, day]; setMealDays(next); if (mealNotifEnabled) await scheduleMealReminder(mealReminderHour, next); }
  async function toggleWaterDay(day: number) { const next = waterDays.includes(day) ? waterDays.filter(d => d !== day) : [...waterDays, day]; setWaterDays(next); if (waterReminderEnabled) await scheduleWaterReminder(waterReminderHour, next); }
  async function handleToggleWeeklySummary() {
    if (weeklySummaryEnabled) { await cancelWeeklySummary(); setWeeklySummaryEnabled(false); }
    else { if (!await askPermission()) return; await scheduleWeeklySummary(true); setWeeklySummaryEnabled(true); }
  }
  async function handleToggleProgramReminder() {
    if (programReminderEnabled) { await cancelProgramReminder(); setProgramReminderEnabled(false); }
    else { if (!await askPermission()) return; await scheduleProgramReminder(programReminderHour); setProgramReminderEnabled(true); }
  }
  async function changeProgramReminderHour(d: number) {
    const h = (programReminderHour + d + 24) % 24;
    setProgramReminderHour(h);
    if (programReminderEnabled) await scheduleProgramReminder(h);
  }
  function handleLogout() {
    Alert.alert(t("profile.logoutTitle"), t("profile.logoutMsg"), [
      { text: t("common.cancel"), style: "cancel" },
      { text: t("profile.logout"), style: "destructive", onPress: () => supabase.auth.signOut() },
    ]);
  }
  function handleDeleteAccount() {
    Alert.alert(ru ? "Удалить аккаунт?" : "Delete Account?",
      ru ? "Всё будет удалено безвозвратно. Отменить нельзя." : "All data will be permanently deleted. This cannot be undone.",
      [{ text: ru ? "Отмена" : "Cancel", style: "cancel" },
       { text: ru ? "Удалить" : "Delete", style: "destructive", onPress: async () => {
         try { const { error } = await supabase.functions.invoke("delete-account"); if (error) throw error; await supabase.auth.signOut(); }
         catch (e: any) { Alert.alert(ru ? "Ошибка" : "Error", e.message); }
       }}]);
  }

  const waterPct  = Math.min(waterMl / 2000, 1);
  const waterDone = waterMl >= 2000;
  const goal      = profile?.goal ? GOAL_CONFIG[profile.goal] : null;
  const bmi       = profile?.weight_kg && profile?.height_cm
    ? profile.weight_kg / Math.pow(profile.height_cm / 100, 2) : null;
  const bmiLabel  = !bmi ? "" : bmi < 18.5 ? t("profile.underweight") : bmi < 25 ? t("profile.normal") : bmi < 30 ? t("profile.overweight") : t("profile.obese");
  const bmiColor  = !bmi ? S.muted : bmi < 18.5 ? "#38bdf8" : bmi < 25 ? S.green : bmi < 30 ? S.orange : S.red;
  const initials  = profile?.name ? profile.name.split(" ").map((w: string) => w[0]).slice(0, 2).join("").toUpperCase() : email[0]?.toUpperCase() ?? "?";

  const MEAS_FIELDS = [
    { key: "chest_cm",    label: ru ? "Грудь"        : "Chest",    val: mChest,    set: setMChest    },
    { key: "waist_cm",    label: ru ? "Талия"        : "Waist",    val: mWaist,    set: setMWaist    },
    { key: "hips_cm",     label: ru ? "Бёдра"        : "Hips",     val: mHips,     set: setMHips     },
    { key: "arms_cm",     label: ru ? "Руки"          : "Arms",     val: mArms,     set: setMArms     },
    { key: "forearms_cm", label: ru ? "Предплечья"   : "Forearms", val: mForearms, set: setMForearms },
    { key: "legs_cm",     label: ru ? "Бёдра (нога)" : "Thighs",   val: mLegs,     set: setMLegs     },
    { key: "calves_cm",   label: ru ? "Икры"         : "Calves",   val: mCalves,   set: setMCalves   },
  ] as const;

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: S.bg }}
      contentContainerStyle={{ paddingTop: 58, paddingBottom: 48 }}
      showsVerticalScrollIndicator={false}
    >

      {/* ── Avatar + name ── */}
      <View style={{ alignItems: "center", paddingHorizontal: 22, paddingBottom: 24, gap: 12 }}>
        <View style={{ width: 88, height: 88, borderRadius: 44, borderWidth: 1.5, borderColor: "rgba(199,168,108,0.45)", overflow: "hidden", backgroundColor: "rgba(199,168,108,0.08)", alignItems: "center", justifyContent: "center" }}>
          {profile?.avatar_url
            ? <Image source={{ uri: profile.avatar_url }} style={{ width: 88, height: 88 }} resizeMode="cover" />
            : <Text style={{ fontFamily: "HankenGrotesk_500Medium", fontSize: 28, color: S.accent, letterSpacing: 1 }}>{initials}</Text>}
        </View>
        <View style={{ alignItems: "center" }}>
          <Text style={{ fontFamily: "Newsreader_400Regular", fontSize: 26, color: S.text, letterSpacing: -0.3 }}>
            {profile?.name || t("profile.athlete")}
          </Text>
          <Text style={{ fontFamily: "HankenGrotesk_400Regular", fontSize: 12, color: S.muted, marginTop: 3 }}>{email}</Text>
          {(profile?.gender || profile?.age) && (
            <Text style={{ fontFamily: "HankenGrotesk_400Regular", fontSize: 13, color: S.muted, marginTop: 5 }}>
              {profile?.gender === "male" ? t("profile.male") : profile?.gender === "female" ? t("profile.female") : ""}
              {profile?.gender && profile?.age ? "  ·  " : ""}
              {profile?.age ? `${profile.age} ${ageLabel(profile.age)}` : ""}
            </Text>
          )}
        </View>
        {goal && (
          <View style={{ flexDirection: "row", alignItems: "center", gap: 6, backgroundColor: "rgba(199,168,108,0.1)", borderRadius: 20, paddingHorizontal: 14, paddingVertical: 8, borderWidth: 1, borderColor: "rgba(199,168,108,0.2)" }}>
            {goal.icon}
            <Text style={{ fontFamily: "HankenGrotesk_500Medium", fontSize: 13, color: goal.color }}>{goal.label}</Text>
          </View>
        )}
      </View>

      {/* ── Stats tiles ── */}
      <View style={{ flexDirection: "row", paddingHorizontal: 22, gap: 11, marginBottom: 14 }}>
        {[
          { label: t("profile.weight"),  value: profile?.weight_kg  ? `${profile.weight_kg}`  : "—", unit: ru ? "кг"   : "kg"   },
          { label: t("profile.height"),  value: profile?.height_cm  ? `${profile.height_cm}`  : "—", unit: ru ? "см"   : "cm"   },
          { label: t("profile.calGoal"), value: profile?.daily_calories_goal ? `${profile.daily_calories_goal}` : "—", unit: ru ? "ккал" : "kcal" },
        ].map((s) => (
          <View key={s.label} style={{ flex: 1, backgroundColor: S.card, borderRadius: 20, borderWidth: 1, borderColor: S.border, padding: 13, alignItems: "center" }}>
            <Text style={{ fontFamily: "Newsreader_400Regular", fontSize: 22, color: S.text, fontVariant: ["tabular-nums"] }}>{s.value}</Text>
            <Text style={{ fontFamily: "HankenGrotesk_500Medium", fontSize: 10, letterSpacing: 0.4, color: S.muted, marginTop: 3 }}>{s.unit}</Text>
            <Text style={{ fontFamily: "HankenGrotesk_400Regular", fontSize: 10, color: S.muted, marginTop: 2 }}>{s.label}</Text>
          </View>
        ))}
      </View>

      {/* ── BMI ── */}
      {bmi !== null && (
        <View style={{ marginHorizontal: 22, backgroundColor: S.card, borderRadius: 20, borderWidth: 1, borderColor: S.border, padding: 18, marginBottom: 14, gap: 10 }}>
          <Text style={{ fontFamily: "HankenGrotesk_500Medium", fontSize: 10, letterSpacing: 1.8, textTransform: "uppercase", color: S.muted }}>
            {t("profile.bmi")}
          </Text>
          <View style={{ flexDirection: "row", alignItems: "flex-end", gap: 10 }}>
            <Text style={{ fontFamily: "Newsreader_400Regular", fontSize: 38, color: bmiColor, fontVariant: ["tabular-nums"] }}>{bmi.toFixed(1)}</Text>
            <Text style={{ fontFamily: "HankenGrotesk_500Medium", fontSize: 13, color: bmiColor, marginBottom: 7 }}>{bmiLabel}</Text>
          </View>
          <View style={{ flexDirection: "row", height: 5, borderRadius: 3, overflow: "hidden", gap: 2 }}>
            {[{ color: "#38bdf8", w: 24 }, { color: S.green, w: 26 }, { color: S.orange, w: 25 }, { color: S.red, w: 25 }].map((seg, i) => (
              <View key={i} style={{ flex: seg.w, backgroundColor: seg.color, opacity: 0.65 }} />
            ))}
          </View>
          <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
            {["<18.5", "18.5", "25", "30+"].map((l) => (
              <Text key={l} style={{ fontFamily: "HankenGrotesk_400Regular", fontSize: 10, color: S.muted }}>{l}</Text>
            ))}
          </View>
        </View>
      )}

      {/* ── Measurements ── */}
      {(() => {
        const hasAny = measurement && MEAS_FIELDS.some(m => (measurement as any)[m.key] != null);
        return (
          <View style={{ marginHorizontal: 22, backgroundColor: S.card, borderRadius: 20, borderWidth: 1, borderColor: S.border, padding: 18, marginBottom: 14 }}>
            <View style={{ flexDirection: "row", alignItems: "center", marginBottom: hasAny ? 14 : 0 }}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 6, flex: 1 }}>
                <Ruler size={14} color={S.text} weight="light" />
                <Text style={{ fontFamily: "HankenGrotesk_600SemiBold", fontSize: 14, color: S.text }}>
                  {ru ? "Замеры" : "Measurements"}
                </Text>
              </View>
              <TouchableOpacity onPress={() => openMeasModal(measurement)}
                style={{ backgroundColor: "rgba(199,168,108,0.1)", borderRadius: 12, paddingHorizontal: 12, paddingVertical: 6, borderWidth: 1, borderColor: "rgba(199,168,108,0.2)" }}>
                <Text style={{ fontFamily: "HankenGrotesk_500Medium", fontSize: 12, color: S.accent }}>
                  {hasAny ? (ru ? "Обновить" : "Update") : (ru ? "+ Добавить" : "+ Add")}
                </Text>
              </TouchableOpacity>
            </View>
            {hasAny ? (
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
                {MEAS_FIELDS.map(m => {
                  const val = (measurement as any)[m.key];
                  if (val == null) return null;
                  return (
                    <View key={m.key} style={{ backgroundColor: S.card2, borderRadius: 12, paddingHorizontal: 11, paddingVertical: 9, minWidth: 78, alignItems: "center", borderWidth: 1, borderColor: S.border }}>
                      <Text style={{ fontFamily: "Newsreader_400Regular", fontSize: 17, color: S.accent, fontVariant: ["tabular-nums"] }}>{val}</Text>
                      <Text style={{ fontFamily: "HankenGrotesk_400Regular", fontSize: 10, color: S.muted, marginTop: 2 }}>{m.label}</Text>
                    </View>
                  );
                })}
              </View>
            ) : (
              <Text style={{ fontFamily: "Newsreader_400Regular_Italic", fontSize: 13, color: S.muted }}>
                {ru ? "Нет данных — добавь первые замеры" : "No data yet — add your first measurements"}
              </Text>
            )}
          </View>
        );
      })()}

      {/* ── Water today ── */}
      <View style={{ marginHorizontal: 22, backgroundColor: S.card, borderRadius: 20, borderWidth: 1, borderColor: waterDone ? `${S.water}55` : S.border, padding: 16, marginBottom: 14 }}>
        <View style={{ flexDirection: "row", alignItems: "center", marginBottom: 10 }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 6, flex: 1 }}>
            <Drop size={14} color={S.water} weight="light" />
            <Text style={{ fontFamily: "HankenGrotesk_600SemiBold", fontSize: 14, color: S.water }}>
              {ru ? "Вода сегодня" : "Water today"}
            </Text>
          </View>
          <TouchableOpacity onPress={() => router.push("/(tabs)/nutrition")}>
            <Text style={{ fontFamily: "HankenGrotesk_500Medium", fontSize: 12, color: S.water }}>
              {ru ? "Добавить →" : "Add →"}
            </Text>
          </TouchableOpacity>
        </View>
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "baseline", marginBottom: 8 }}>
          <Text style={{ fontFamily: "Newsreader_400Regular", fontSize: 20, color: waterDone ? S.green : S.water, fontVariant: ["tabular-nums"] }}>
            {(waterMl / 1000).toFixed(1)} л
          </Text>
          <Text style={{ fontFamily: "HankenGrotesk_400Regular", fontSize: 11, color: S.muted }}>/ 2.0 л</Text>
        </View>
        <View style={{ height: 4, borderRadius: 4, backgroundColor: S.border, overflow: "hidden" }}>
          <View style={{ height: 4, borderRadius: 4, backgroundColor: waterDone ? S.green : S.water, width: `${waterPct * 100}%` }} />
        </View>
      </View>

      {/* ── Reminders ── */}
      <Text style={{ fontFamily: "HankenGrotesk_500Medium", fontSize: 10, letterSpacing: 2.2, textTransform: "uppercase", color: S.muted, marginBottom: 10, marginLeft: 22 }}>
        {ru ? "Напоминания" : "Reminders"}
      </Text>
      <View style={{ marginHorizontal: 22, backgroundColor: S.card, borderRadius: 20, borderWidth: 1, borderColor: S.border, overflow: "hidden", marginBottom: 20 }}>
        <NotifRow
          icon={<Barbell size={17} color={S.accent} weight="light" />}
          label={ru ? "Тренировка" : "Workout"}
          enabled={notificationsEnabled} hour={workoutReminderHour}
          color={S.accent} days={workoutDays} lang={lang}
          onToggle={handleToggleWorkout}
          onDec={() => changeWorkoutHour(-1)} onInc={() => changeWorkoutHour(+1)}
          onDayToggle={toggleWorkoutDay} S={S}
        />
        <View style={{ height: 1, backgroundColor: S.border }} />
        <NotifRow
          icon={<ForkKnife size={17} color={S.carbs as string} weight="light" />}
          label={ru ? "Питание" : "Nutrition"}
          enabled={mealNotifEnabled} hour={mealReminderHour}
          color={S.orange} days={mealDays} lang={lang}
          onToggle={handleToggleMeal}
          onDec={() => changeMealHour(-1)} onInc={() => changeMealHour(+1)}
          onDayToggle={toggleMealDay} S={S}
        />
        <View style={{ height: 1, backgroundColor: S.border }} />
        <NotifRow
          icon={<Drop size={17} color={S.water} weight="light" />}
          label={ru ? "Вода" : "Water"}
          enabled={waterReminderEnabled} hour={waterReminderHour}
          color={S.water} days={waterDays} lang={lang}
          onToggle={handleToggleWater}
          onDec={() => changeWaterHour(-1)} onInc={() => changeWaterHour(+1)}
          onDayToggle={toggleWaterDay} S={S}
        />
        <View style={{ height: 1, backgroundColor: S.border }} />
        <SimpleNotifRow
          icon={<ChartBar size={17} color={S.green} weight="light" />}
          label={ru ? "Итоги недели (вс, 20:00)" : "Weekly summary (Sun, 20:00)"}
          enabled={weeklySummaryEnabled} showHour={false}
          color={S.green}
          onToggle={handleToggleWeeklySummary} S={S}
        />
        <View style={{ height: 1, backgroundColor: S.border }} />
        <SimpleNotifRow
          icon={<CalendarCheck size={17} color={S.orange} weight="light" />}
          label={ru ? "Напоминание о программе" : "Program reminder"}
          enabled={programReminderEnabled} hour={programReminderHour} showHour
          color={S.orange}
          onToggle={handleToggleProgramReminder}
          onDec={() => changeProgramReminderHour(-1)}
          onInc={() => changeProgramReminderHour(+1)}
          S={S}
        />
      </View>

      {/* ── Actions ── */}
      <AnimatedPressable onPress={() => router.push("/profile/edit")}
        style={{ marginHorizontal: 22, height: 50, borderRadius: 16, backgroundColor: "#C7A86C", alignItems: "center", justifyContent: "center", flexDirection: "row", gap: 8, marginBottom: 14, shadowColor: "#C7A86C", shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.22, shadowRadius: 20, elevation: 4 }}>
        <PencilSimple size={17} color="#0D3A35" weight="light" />
        <Text style={{ fontFamily: "HankenGrotesk_600SemiBold", fontSize: 15, color: "#0D3A35" }}>{t("profile.editProfile")}</Text>
      </AnimatedPressable>

      <View style={{ marginHorizontal: 22, backgroundColor: S.card, borderRadius: 20, borderWidth: 1, borderColor: S.border, overflow: "hidden", marginBottom: 14 }}>
        <SettingsRow icon={<Heart size={16} color={S.accent} weight="light" />} label={ru ? "Здоровье" : "Health"} onPress={() => router.push("/health" as any)} S={S} />
        <SettingsRow icon={<ArrowSquareOut size={16} color={S.accent} weight="light" />} label={ru ? "Экспорт данных" : "Export Data"} onPress={() => router.push("/export" as any)} S={S} />
        <View style={{ borderBottomWidth: 0 }}>
          <SettingsRow icon={<Gear size={16} color={S.accent} weight="light" />} label={t("profile.settings")} onPress={() => router.push("/settings")} S={S} />
        </View>
      </View>

      <View style={{ marginHorizontal: 22, backgroundColor: S.card, borderRadius: 20, borderWidth: 1, borderColor: S.border, overflow: "hidden", marginBottom: 14 }}>
        <TouchableOpacity activeOpacity={0.85} onPress={handleLogout}
          style={{ flexDirection: "row", alignItems: "center", gap: 14, paddingHorizontal: 16, paddingVertical: 15, borderBottomWidth: 1, borderColor: S.border }}>
          <View style={{ width: 36, height: 36, borderRadius: 12, backgroundColor: `${S.red}18`, borderWidth: 1, borderColor: `${S.red}22`, alignItems: "center", justifyContent: "center" }}>
            <SignOut size={16} color={S.red} weight="light" />
          </View>
          <Text style={{ fontFamily: "HankenGrotesk_500Medium", fontSize: 14, color: S.red, flex: 1 }}>{t("profile.logout")}</Text>
        </TouchableOpacity>
        <TouchableOpacity activeOpacity={0.85} onPress={handleDeleteAccount}
          style={{ flexDirection: "row", alignItems: "center", gap: 14, paddingHorizontal: 16, paddingVertical: 15 }}>
          <View style={{ width: 36, height: 36, borderRadius: 12, backgroundColor: `${S.red}10`, borderWidth: 1, borderColor: `${S.red}18`, alignItems: "center", justifyContent: "center" }}>
            <Trash size={16} color={`${S.red}AA`} weight="light" />
          </View>
          <Text style={{ fontFamily: "HankenGrotesk_500Medium", fontSize: 14, color: `${S.red}AA`, flex: 1 }}>{ru ? "Удалить аккаунт" : "Delete Account"}</Text>
        </TouchableOpacity>
      </View>

      {/* Legal + version */}
      <View style={{ flexDirection: "row", justifyContent: "center", marginTop: 4 }}>
        <TouchableOpacity onPress={() => router.push("/privacy" as any)}>
          <Text style={{ fontFamily: "HankenGrotesk_400Regular", fontSize: 11, color: S.muted, textDecorationLine: "underline" }}>{ru ? "Политика конфиденциальности" : "Privacy Policy"}</Text>
        </TouchableOpacity>
      </View>
      <Text style={{ fontFamily: "HankenGrotesk_400Regular", fontSize: 10, textAlign: "center", color: S.muted, marginTop: 8 }}>{t("profile.version")}</Text>

      {/* ── Measurements modal ── */}
      <Modal visible={measModal} transparent animationType="slide" onRequestClose={() => setMeasModal(false)}>
        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
          <TouchableOpacity style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.65)", justifyContent: "flex-end" }} activeOpacity={1} onPress={() => setMeasModal(false)}>
            <TouchableOpacity activeOpacity={1}>
              <ScrollView style={{ backgroundColor: S.card, borderTopLeftRadius: 28, borderTopRightRadius: 28, borderTopWidth: 1, borderColor: S.border }}
                contentContainerStyle={{ padding: 20, paddingBottom: 44 }} keyboardShouldPersistTaps="handled">
                <View style={{ width: 36, height: 4, backgroundColor: S.border, borderRadius: 2, alignSelf: "center", marginBottom: 18 }} />
                <Text style={{ fontFamily: "Newsreader_400Regular", fontSize: 20, color: S.text, marginBottom: 18 }}>
                  {ru ? "Замеры тела (см)" : "Body measurements (cm)"}
                </Text>
                {MEAS_FIELDS.map((f, i) => (
                  <View key={f.key} style={{ flexDirection: "row", alignItems: "center", paddingVertical: 11, borderBottomWidth: i < MEAS_FIELDS.length - 1 ? 1 : 0, borderColor: S.border }}>
                    <Text style={{ fontFamily: "HankenGrotesk_400Regular", fontSize: 14, color: S.textSub, flex: 1 }}>{f.label}</Text>
                    <TextInput
                      style={{ backgroundColor: S.card2, borderWidth: 1, borderColor: S.border, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 9, fontFamily: "HankenGrotesk_600SemiBold", fontSize: 15, color: S.text, textAlign: "center", minWidth: 80, fontVariant: ["tabular-nums"] }}
                      placeholder="—" placeholderTextColor={S.muted}
                      keyboardType="decimal-pad" value={f.val} onChangeText={f.set as (v: string) => void}
                    />
                    <Text style={{ fontFamily: "HankenGrotesk_400Regular", fontSize: 12, color: S.muted, marginLeft: 6, width: 20 }}>см</Text>
                  </View>
                ))}
                <TouchableOpacity style={{ backgroundColor: "#C7A86C", borderRadius: 16, height: 50, alignItems: "center", justifyContent: "center", marginTop: 20 }}
                  onPress={saveMeasurement} disabled={measSaving}>
                  <Text style={{ fontFamily: "HankenGrotesk_600SemiBold", fontSize: 15, color: "#0D3A35" }}>
                    {measSaving ? "..." : (ru ? "Сохранить" : "Save")}
                  </Text>
                </TouchableOpacity>
              </ScrollView>
            </TouchableOpacity>
          </TouchableOpacity>
        </KeyboardAvoidingView>
      </Modal>

    </ScrollView>
  );
}
