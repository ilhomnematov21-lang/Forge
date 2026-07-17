import { useState, useCallback, useMemo } from "react";
import {
  View, Text, ScrollView, TouchableOpacity, Modal,
  TextInput, ActivityIndicator, KeyboardAvoidingView, Platform,
} from "react-native";
import { Alert } from "../../components/ForgeAlert";
import Svg, { Polyline, Circle as SvgCircle, Text as SvgText } from "react-native-svg";
import { useFocusEffect, router } from "expo-router";
import { useQueryClient } from "@tanstack/react-query";
import { Camera, ArrowRight, Barbell, Fire, Scales, Ruler } from "phosphor-react-native";
import { AnimatedPressable } from "../../components/AnimatedIcon";
import { supabase } from "../../lib/supabase";
import { useSettings } from "../../lib/settings-context";
import { useProgressData } from "../../hooks/use-progress-data";
import { useBodyMeasurements, type BodyMeasurementRow } from "../../hooks/use-body-measurements";
import type { BodyLog, Workout } from "../../types/database";
import { displayWorkoutTitle } from "../../lib/workout-title";

type Period = "7d" | "30d" | "90d";
const PERIODS: Period[] = ["7d", "30d", "90d"];

function movingAvg(values: number[], win = 7): number[] {
  const half = Math.floor(win / 2);
  return values.map((_, i) => {
    const start = Math.max(0, i - half);
    const end   = Math.min(values.length, i + half + 1);
    const slice = values.slice(start, end);
    return slice.reduce((a, b) => a + b, 0) / slice.length;
  });
}

// ─── Weight line chart ────────────────────────────────────────────────────────
function WeightLineChart({ data, width, height = 130, accent, S }: {
  data: { value: number; label: string }[]; width: number; height?: number; accent: string; S: any;
}) {
  if (data.length < 2 || width <= 0) return null;
  const values   = data.map((d) => d.value);
  const smValues = movingAvg(values, 7);
  const pad      = { t: 8, b: 26, l: 6, r: 6 };
  const cW = width - pad.l - pad.r;
  const cH = height - pad.t - pad.b;
  const allV = [...values, ...smValues];
  const minV = Math.min(...allV) - 0.2;
  const maxV = Math.max(...allV) + 0.2;
  const rangeV = maxV - minV || 1;
  const xAt = (i: number) => pad.l + (i / (values.length - 1)) * cW;
  const yAt = (v: number) => pad.t + cH - ((v - minV) / rangeV) * cH;
  const smPts  = smValues.map((v, i) => `${xAt(i)},${yAt(v)}`).join(" ");
  const rawPts = values.map((v, i) => `${xAt(i)},${yAt(v)}`).join(" ");
  const labelIdx = Array.from(new Set([0, Math.floor(data.length / 2), data.length - 1]));
  return (
    <Svg width={width} height={height}>
      {values.map((v, i) => <SvgCircle key={i} cx={xAt(i)} cy={yAt(v)} r={2.5} fill={accent + "55"} />)}
      <Polyline points={rawPts} fill="none" stroke={accent + "33"} strokeWidth={1} />
      <Polyline points={smPts} fill="none" stroke={accent} strokeWidth={2.5} strokeLinejoin="round" strokeLinecap="round" />
      <SvgCircle cx={xAt(values.length - 1)} cy={yAt(smValues[smValues.length - 1])} r={5} fill={accent} />
      {labelIdx.map((i, idx) => (
        <SvgText key={idx} x={xAt(i)} y={height - 4}
          textAnchor={i === 0 ? "start" : i === data.length - 1 ? "end" : "middle"}
          fontSize={10} fill={S.muted}>
          {data[i].label}
        </SvgText>
      ))}
    </Svg>
  );
}

// ─── Bar chart ────────────────────────────────────────────────────────────────
const TOOLTIP_W = 108;
const BAR_GAP   = 3;

function BarChart({ data, height = 90, color, S, formatValue }: {
  data: { value: number; label: string }[];
  height?: number;
  color: string;
  S: any;
  formatValue?: (v: number) => string;
}) {
  const [activeIdx,   setActiveIdx]   = useState<number | null>(null);
  const [containerW,  setContainerW]  = useState(0);

  if (data.length === 0) return null;
  const values = data.map((d) => d.value);
  const max    = Math.max(...values) || 1;

  const barW       = containerW > 0 ? (containerW - (data.length - 1) * BAR_GAP) / data.length : 0;
  const tooltipLeft = activeIdx !== null && barW > 0
    ? Math.min(Math.max(activeIdx * (barW + BAR_GAP) + barW / 2 - TOOLTIP_W / 2, 0), containerW - TOOLTIP_W)
    : 0;

  return (
    <View onLayout={(e) => setContainerW(e.nativeEvent.layout.width)}>
      {/* Tooltip */}
      <View style={{ height: 26, marginBottom: 4 }}>
        {activeIdx !== null && barW > 0 && (
          <View style={{
            position: "absolute", left: tooltipLeft, top: 0,
            width: TOOLTIP_W, backgroundColor: color,
            borderRadius: 8, paddingHorizontal: 8, paddingVertical: 4,
            alignItems: "center",
          }}>
            <Text style={{ fontFamily: "HankenGrotesk_600SemiBold", fontSize: 11, color: "#14161A" }}>
              {data[activeIdx].label}
              {formatValue && data[activeIdx].value > 0 ? ` · ${formatValue(data[activeIdx].value)}` : ""}
            </Text>
          </View>
        )}
      </View>

      {/* Bars */}
      <View style={{ height, flexDirection: "row", alignItems: "flex-end", gap: BAR_GAP }}>
        {data.map((d, i) => {
          const pct    = d.value / max;
          const barH   = Math.max(4, pct * (height - 10));
          const active = activeIdx === i;
          return (
            <TouchableOpacity
              key={i}
              style={{ flex: 1, alignItems: "center", justifyContent: "flex-end" }}
              onPress={() => setActiveIdx(active ? null : i)}
              activeOpacity={0.75}
            >
              <View style={{
                width: "100%", height: barH,
                backgroundColor: color,
                borderRadius: 4,
                opacity: active ? 1 : 0.35 + pct * 0.65,
              }} />
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Date labels */}
      <View style={{ flexDirection: "row", gap: BAR_GAP, marginTop: 4 }}>
        {data.map((d, i) => (
          <View key={i} style={{ flex: 1, alignItems: "center" }}>
            {(i === 0 || i === Math.floor(data.length / 2) || i === data.length - 1) && (
              <Text style={{
                fontFamily: "HankenGrotesk_400Regular", fontSize: 10,
                color: activeIdx === i ? color : S.muted,
              }}>
                {d.label}
              </Text>
            )}
          </View>
        ))}
      </View>
    </View>
  );
}

// ─── Log weight modal ─────────────────────────────────────────────────────────
function LogWeightModal({ visible, onClose, onSaved }: { visible: boolean; onClose: () => void; onSaved: () => void }) {
  const { colors: S, t, lang } = useSettings();
  const [weight, setWeight] = useState("");
  const [note,   setNote]   = useState("");
  const [saving, setSaving] = useState(false);
  const ru = lang === "ru";

  async function handleSave() {
    const w = parseFloat(weight);
    if (!w || w < 20 || w > 300) { Alert.alert(t("common.error"), ru ? "20–300 кг" : "20–300 kg"); return; }
    setSaving(true);
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    const { error } = await (supabase as any).from("body_logs").insert({
      user_id: user.id, weight_kg: w, notes: note.trim() || null, logged_at: new Date().toISOString(),
    });
    await (supabase as any).from("profiles").update({ weight_kg: w }).eq("id", user.id);
    setSaving(false);
    if (error) { Alert.alert(t("common.error"), error.message); return; }
    setWeight(""); setNote("");
    onSaved(); onClose();
  }

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <TouchableOpacity style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.7)", justifyContent: "flex-end" }} activeOpacity={1} onPress={onClose}>
        <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"}>
          <TouchableOpacity activeOpacity={1}>
            <View style={{ backgroundColor: S.card, borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 24, paddingBottom: 44, borderTopWidth: 1, borderColor: S.border }}>
              <View style={{ width: 36, height: 4, backgroundColor: S.border, borderRadius: 2, alignSelf: "center", marginBottom: 20 }} />
              <Text style={{ fontFamily: "Newsreader_400Regular", fontSize: 22, color: S.text, marginBottom: 22 }}>{t("progress.logWeightTitle")}</Text>
              <Text style={{ fontFamily: "HankenGrotesk_500Medium", fontSize: 11, letterSpacing: 1.6, textTransform: "uppercase", color: S.muted, marginBottom: 10 }}>
                {t("progress.weightKg")}
              </Text>
              <TextInput
                style={{ backgroundColor: S.card2, borderWidth: 1, borderColor: S.border, borderRadius: 16, paddingHorizontal: 16, paddingVertical: 16, fontFamily: "Newsreader_400Regular", fontSize: 32, textAlign: "center", color: S.text, marginBottom: 14, fontVariant: ["tabular-nums"] }}
                placeholder="75.0" placeholderTextColor={S.muted}
                keyboardType="decimal-pad" value={weight} onChangeText={setWeight} autoFocus
              />
              <TextInput
                style={{ backgroundColor: S.card2, borderWidth: 1, borderColor: S.border, borderRadius: 16, paddingHorizontal: 16, paddingVertical: 12, fontFamily: "HankenGrotesk_400Regular", fontSize: 14, color: S.text, marginBottom: 22 }}
                placeholder={t("progress.notePlaceholder")} placeholderTextColor={S.muted}
                value={note} onChangeText={setNote}
              />
              <TouchableOpacity style={{ backgroundColor: "#C7A86C", borderRadius: 16, height: 50, alignItems: "center", justifyContent: "center" }}
                onPress={handleSave} disabled={saving}>
                {saving
                  ? <ActivityIndicator color="#0D3A35" />
                  : <Text style={{ fontFamily: "HankenGrotesk_600SemiBold", fontSize: 15, color: "#0D3A35" }}>{t("progress.save")}</Text>}
              </TouchableOpacity>
            </View>
          </TouchableOpacity>
        </KeyboardAvoidingView>
      </TouchableOpacity>
    </Modal>
  );
}

// ─── Main screen ──────────────────────────────────────────────────────────────
export default function ProgressScreen() {
  const { colors: S, t, lang } = useSettings();
  const queryClient = useQueryClient();
  const ru = lang === "ru";

  const [period,          setPeriod]       = useState<Period>("30d");
  const [modalVisible,    setModal]        = useState(false);
  const [chartWidth,      setChartWidth]   = useState(0);
  const [measHistoryOpen, setMeasHistory]  = useState(false);

  // ── Query ──
  const { data, isLoading: loading, refetch } = useProgressData(period);
  const { data: measRows = [] }               = useBodyMeasurements();

  // ── Focus refetch ──
  useFocusEffect(useCallback(() => {
    queryClient.invalidateQueries({ queryKey: ["progress_data"] });
    queryClient.invalidateQueries({ queryKey: ["profile"] });
    queryClient.invalidateQueries({ queryKey: ["body_measurements"] });
  }, [queryClient]));

  // ── Chart computation (derived from raw data) ──
  const { calByDay, waterByDay, actByDay, avgCalories, avgWaterL } = useMemo(() => {
    if (!data) return { calByDay: [], waterByDay: [], actByDay: [], avgCalories: null, avgWaterL: null };

    const { foodLogs, waterLogs, workouts } = data;
    const locale = lang === "ru" ? "ru-RU" : "en-US";

    const byDay: Record<string, number> = {};
    for (const log of foodLogs) {
      const day = (log.logged_at as string).split("T")[0];
      byDay[day] = (byDay[day] ?? 0) + log.calories;
    }
    const calDays = Object.values(byDay);
    const avgCal = calDays.length > 0
      ? Math.round(calDays.reduce((a, b) => a + b, 0) / calDays.length)
      : null;

    const waterDayMap: Record<string, number> = {};
    for (const log of waterLogs) {
      const day = (log.logged_at as string).split("T")[0];
      waterDayMap[day] = (waterDayMap[day] ?? 0) + log.amount_ml;
    }
    const waterVals = Object.values(waterDayMap);
    const avgWater = waterVals.length > 0
      ? Math.round(waterVals.reduce((a, b) => a + b, 0) / waterVals.length) / 1000
      : null;

    const actDayMap: Record<string, number> = {};
    for (const w of workouts) {
      if (!w.finished_at) continue;
      const day = (w.finished_at as string).split("T")[0];
      actDayMap[day] = (actDayMap[day] ?? 0) + ((w.duration_seconds as number) ?? 0);
    }

    const daysToShow = period === "7d" ? 7 : 14;
    const calChart: { value: number; label: string }[]   = [];
    const waterChart: { value: number; label: string }[] = [];
    const actChart: { value: number; label: string }[]   = [];

    for (let i = daysToShow - 1; i >= 0; i--) {
      const d = new Date(); d.setDate(d.getDate() - i);
      const key   = d.toISOString().split("T")[0];
      const label = d.toLocaleDateString(locale, { day: "numeric", month: "short" }).replace(".", "");
      calChart.push({ value: byDay[key] ?? 0, label });
      waterChart.push({ value: waterDayMap[key] ?? 0, label });
      actChart.push({ value: actDayMap[key] ? Math.round(actDayMap[key] / 60) : 0, label });
    }

    return { calByDay: calChart, waterByDay: waterChart, actByDay: actChart, avgCalories: avgCal, avgWaterL: avgWater };
  }, [data, period, lang]);

  // ── Derived values ──
  const bodyLogs     = data?.bodyLogs ?? [];
  const workouts     = data?.workouts ?? [];
  const latestWeight = bodyLogs.length > 0 ? bodyLogs[bodyLogs.length - 1].weight_kg : null;
  const firstWeight  = bodyLogs.length > 1 ? bodyLogs[0].weight_kg : null;
  const weightDelta  = latestWeight !== null && firstWeight !== null ? Math.round((latestWeight - firstWeight) * 10) / 10 : null;
  const totalMinutes = workouts.reduce((s, w) => s + Math.round((w.duration_seconds ?? 0) / 60), 0);
  const weeksInPeriod = period === "7d" ? 1 : period === "30d" ? 4 : 12;
  const ratePerWeek  = weightDelta !== null ? Math.abs(weightDelta / weeksInPeriod).toFixed(1) : null;

  function fmtDur(sec: number) {
    const m = Math.round(sec / 60);
    if (m >= 60) { const h = Math.floor(m / 60); return ru ? `${h}ч ${m % 60}м` : `${h}h ${m % 60}m`; }
    return ru ? `${m}м` : `${m}m`;
  }
  function fmtDate(iso: string) {
    return new Date(iso).toLocaleDateString(lang === "ru" ? "ru-RU" : "en-US", { day: "numeric", month: "short", weekday: "short" });
  }

  const weightChartData = bodyLogs.map((l) => ({
    value: l.weight_kg,
    label: new Date(l.logged_at).toLocaleDateString(lang === "ru" ? "ru-RU" : "en-US", { day: "numeric", month: "short" }).replace(".", ""),
  }));

  function handleWeightSaved() {
    queryClient.invalidateQueries({ queryKey: ["progress_data"] });
    queryClient.invalidateQueries({ queryKey: ["profile"] });
  }

  return (
    <>
      <LogWeightModal visible={modalVisible} onClose={() => setModal(false)} onSaved={handleWeightSaved} />

      <ScrollView
        style={{ flex: 1, backgroundColor: S.bg }}
        contentContainerStyle={{ paddingTop: 58, paddingBottom: 40 }}
        showsVerticalScrollIndicator={false}
      >
        {/* ── Header ── */}
        <View style={{ paddingHorizontal: 22, marginBottom: 18 }}>
          <Text style={{ fontFamily: "HankenGrotesk_500Medium", fontSize: 10, letterSpacing: 2.2, textTransform: "uppercase", color: S.muted }}>
            {ru ? "Аналитика" : "Analytics"}
          </Text>
          <Text style={{ fontFamily: "Newsreader_400Regular", fontSize: 28, lineHeight: 31, color: S.text, letterSpacing: -0.3, marginTop: 9 }}>
            {t("progress.title")}
          </Text>
        </View>

        {/* ── Progress photos link ── */}
        <TouchableOpacity activeOpacity={0.85} onPress={() => router.push("/progress/photos" as any)}
          style={{ marginHorizontal: 22, marginBottom: 16, backgroundColor: S.card, borderRadius: 20, borderWidth: 1, borderColor: S.border, padding: 16, flexDirection: "row", alignItems: "center", gap: 14 }}>
          <View style={{ width: 36, height: 36, borderRadius: 12, backgroundColor: "rgba(199,168,108,0.1)", borderWidth: 1, borderColor: "rgba(199,168,108,0.16)", alignItems: "center", justifyContent: "center" }}>
            <Camera size={18} color={S.accent} weight="light" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={{ fontFamily: "HankenGrotesk_600SemiBold", fontSize: 14, color: S.text }}>{ru ? "Прогресс-фото" : "Progress Photos"}</Text>
            <Text style={{ fontFamily: "HankenGrotesk_400Regular", fontSize: 12, color: S.muted, marginTop: 2 }}>
              {ru ? "Раз в неделю · сравни изменения" : "Weekly photo · compare changes"}
            </Text>
          </View>
          <ArrowRight size={15} color={S.muted} weight="light" />
        </TouchableOpacity>

        {/* ── Period selector ── */}
        <View style={{ flexDirection: "row", gap: 8, paddingHorizontal: 22, marginBottom: 18 }}>
          {PERIODS.map((p) => (
            <TouchableOpacity key={p} onPress={() => setPeriod(p)}
              style={{ flex: 1, paddingVertical: 9, borderRadius: 12, alignItems: "center", borderWidth: 1, borderColor: period === p ? S.accent : S.border, backgroundColor: period === p ? `${S.accent}18` : S.card }}>
              <Text style={{ fontFamily: "HankenGrotesk_500Medium", fontSize: 13, color: period === p ? S.accent : S.muted }}>
                {ru ? p.replace("d", "д") : p}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {loading ? (
          <View style={{ paddingHorizontal: 22, gap: 12 }}>
            {[100, 160, 80].map((h, i) => (
              <View key={i} style={{ height: h, backgroundColor: S.card, borderRadius: 20, borderWidth: 1, borderColor: S.border }} />
            ))}
          </View>
        ) : (
          <>
            {/* ── Stat tiles ── */}
            <View style={{ flexDirection: "row", gap: 11, paddingHorizontal: 22, marginBottom: 14 }}>
              {[
                { icon: <Barbell size={18} color={S.accent} weight="light" />, label: t("progress.workouts"),    value: `${workouts.length}`, sub: `${totalMinutes} ${t("progress.totalMin")}` },
                { icon: <Fire size={18} color={S.orange} weight="fill" />,     label: t("progress.avgCalories"), value: avgCalories !== null ? `${avgCalories}` : "—", sub: t("progress.perDay") },
                { icon: <Scales size={18} color={S.accent} weight="light" />,  label: t("progress.weight"),      value: latestWeight !== null ? `${latestWeight}` : "—", sub: weightDelta !== null ? `${weightDelta > 0 ? "+" : ""}${weightDelta} ${ru ? "кг" : "kg"}` : (ru ? "кг" : "kg") },
              ].map((s) => (
                <View key={s.label} style={{ flex: 1, backgroundColor: S.card, borderRadius: 20, borderWidth: 1, borderColor: S.border, padding: 13 }}>
                  {s.icon}
                  <Text style={{ fontFamily: "Newsreader_400Regular", fontSize: 22, color: S.text, marginTop: 8, fontVariant: ["tabular-nums"] }}>{s.value}</Text>
                  <Text style={{ fontFamily: "HankenGrotesk_500Medium", fontSize: 10, letterSpacing: 0.3, color: S.muted, marginTop: 3 }}>{s.label}</Text>
                  <Text style={{ fontFamily: "HankenGrotesk_400Regular", fontSize: 10, color: S.muted, marginTop: 1 }}>{s.sub}</Text>
                </View>
              ))}
            </View>

            {/* ── Insight ── */}
            {bodyLogs.length >= 2 && weightDelta !== null && (
              <View style={{ marginHorizontal: 22, marginBottom: 14, backgroundColor: `${S.accent}10`, borderRadius: 20, borderWidth: 1, borderColor: `${S.accent}33`, padding: 16 }}>
                <Text style={{ fontFamily: "HankenGrotesk_500Medium", fontSize: 10, letterSpacing: 2, textTransform: "uppercase", color: "rgba(199,168,108,0.65)", marginBottom: 8 }}>
                  {ru ? "Инсайт" : "Insight"}
                </Text>
                <Text style={{ fontFamily: "Newsreader_400Regular", fontSize: 15, lineHeight: 21, color: S.text }}>
                  {weightDelta < -0.1
                    ? `${ru ? "За период потеряно" : "Lost"} ${Math.abs(weightDelta)} ${t("common.kg")} · ${ru ? "темп" : "pace"} ${ratePerWeek} ${t("common.kg")}/${ru ? "нед" : "wk"}`
                    : weightDelta > 0.1
                    ? `${ru ? "За период набрано" : "Gained"} ${weightDelta} ${t("common.kg")} · ${ru ? "темп" : "pace"} +${ratePerWeek} ${t("common.kg")}/${ru ? "нед" : "wk"}`
                    : ru ? "Вес стабилен за период" : "Weight is stable"}
                </Text>
              </View>
            )}

            {/* ── Weight card ── */}
            <View style={{ marginHorizontal: 22, marginBottom: 14, backgroundColor: S.card, borderRadius: 20, borderWidth: 1, borderColor: S.border, padding: 18 }}>
              <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
                <View>
                  <Text style={{ fontFamily: "HankenGrotesk_600SemiBold", fontSize: 14, color: S.text }}>{t("progress.bodyWeight")}</Text>
                  {weightDelta !== null && (
                    <Text style={{ fontFamily: "HankenGrotesk_500Medium", fontSize: 12, color: weightDelta < 0 ? S.green : S.red, marginTop: 3 }}>
                      {weightDelta < 0 ? "▼" : "▲"} {Math.abs(weightDelta)} {t("common.kg")}
                    </Text>
                  )}
                </View>
                <AnimatedPressable style={{ backgroundColor: "#C7A86C", borderRadius: 12, paddingHorizontal: 14, paddingVertical: 8 }} onPress={() => setModal(true)}>
                  <Text style={{ fontFamily: "HankenGrotesk_600SemiBold", fontSize: 12, color: "#0D3A35" }}>{t("progress.logWeight")}</Text>
                </AnimatedPressable>
              </View>

              {bodyLogs.length >= 2 ? (
                <View onLayout={(e) => setChartWidth(e.nativeEvent.layout.width)}>
                  <WeightLineChart data={weightChartData} width={chartWidth} height={140} accent={S.accent} S={S} />
                </View>
              ) : bodyLogs.length === 1 ? (
                <View style={{ alignItems: "center", paddingVertical: 16 }}>
                  <Text style={{ fontFamily: "Newsreader_400Regular", fontSize: 38, color: S.accent, fontVariant: ["tabular-nums"] }}>
                    {bodyLogs[0].weight_kg} {ru ? "кг" : "kg"}
                  </Text>
                  <Text style={{ fontFamily: "HankenGrotesk_400Regular", fontSize: 12, color: S.muted, marginTop: 4 }}>{t("progress.moreLogs")}</Text>
                </View>
              ) : (
                <View style={{ alignItems: "center", paddingVertical: 24, gap: 10 }}>
                  <Text style={{ fontFamily: "Newsreader_400Regular_Italic", fontSize: 14, color: S.muted, textAlign: "center" }}>{t("progress.noLogs")}</Text>
                  <AnimatedPressable style={{ backgroundColor: "#C7A86C", borderRadius: 12, paddingHorizontal: 20, paddingVertical: 10 }} onPress={() => setModal(true)}>
                    <Text style={{ fontFamily: "HankenGrotesk_600SemiBold", fontSize: 13, color: "#0D3A35" }}>{t("progress.logWeight")}</Text>
                  </AnimatedPressable>
                </View>
              )}

              {bodyLogs.length > 0 && (
                <View style={{ marginTop: 14, borderTopWidth: 1, borderColor: S.border, paddingTop: 12, gap: 2 }}>
                  {[...bodyLogs].reverse().slice(0, 4).map((log) => (
                    <View key={log.id} style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingVertical: 7 }}>
                      <Text style={{ fontFamily: "HankenGrotesk_400Regular", fontSize: 12, color: S.muted }}>{fmtDate(log.logged_at)}</Text>
                      <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
                        {log.notes ? <Text style={{ fontFamily: "HankenGrotesk_400Regular", fontSize: 11, color: S.muted }} numberOfLines={1}>{log.notes}</Text> : null}
                        <Text style={{ fontFamily: "Newsreader_400Regular", fontSize: 16, color: S.accent, fontVariant: ["tabular-nums"] }}>
                          {log.weight_kg} {ru ? "кг" : "kg"}
                        </Text>
                      </View>
                    </View>
                  ))}
                </View>
              )}
            </View>

            {/* ── Body measurements ── */}
            {measRows.length === 0 && (
              <View style={{ marginHorizontal: 22, marginBottom: 14, backgroundColor: S.card, borderRadius: 20, borderWidth: 1, borderColor: S.border, padding: 18 }}>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 14 }}>
                  <Ruler size={16} color={S.accent} weight="light" />
                  <Text style={{ fontFamily: "HankenGrotesk_600SemiBold", fontSize: 14, color: S.text }}>
                    {ru ? "Замеры тела" : "Body measurements"}
                  </Text>
                </View>
                <View style={{ alignItems: "center", paddingVertical: 16, gap: 10 }}>
                  <Text style={{ fontFamily: "Newsreader_400Regular_Italic", fontSize: 14, color: S.muted, textAlign: "center" }}>
                    {ru ? "Отслеживай грудь, талию, бёдра и руки" : "Track chest, waist, hips and arms"}
                  </Text>
                  <AnimatedPressable
                    onPress={() => router.push("/(tabs)/profile")}
                    style={{ backgroundColor: `${S.accent}18`, borderRadius: 12, paddingHorizontal: 18, paddingVertical: 9, borderWidth: 1, borderColor: `${S.accent}33` }}
                  >
                    <Text style={{ fontFamily: "HankenGrotesk_600SemiBold", fontSize: 13, color: S.accent }}>
                      {ru ? "Добавить в профиле" : "Add in Profile"}
                    </Text>
                  </AnimatedPressable>
                </View>
              </View>
            )}
            {measRows.length > 0 && (() => {
              const latest = measRows[measRows.length - 1];
              const first  = measRows.length > 1 ? measRows[0] : null;
              const FIELDS: { key: keyof BodyMeasurementRow; labelRu: string; labelEn: string }[] = [
                { key: "chest_cm",    labelRu: "Грудь",  labelEn: "Chest"   },
                { key: "waist_cm",    labelRu: "Талия",  labelEn: "Waist"   },
                { key: "hips_cm",     labelRu: "Бёдра",  labelEn: "Hips"    },
                { key: "arms_cm",     labelRu: "Руки",   labelEn: "Arms"    },
                { key: "forearms_cm", labelRu: "Предпл", labelEn: "Forearm" },
                { key: "legs_cm",     labelRu: "Бедро",  labelEn: "Thigh"   },
                { key: "calves_cm",   labelRu: "Икры",   labelEn: "Calves"  },
              ];
              const filled = FIELDS.filter(f => latest[f.key] != null);
              if (filled.length === 0) return null;
              return (
                <View style={{ marginHorizontal: 22, marginBottom: 14, backgroundColor: S.card, borderRadius: 20, borderWidth: 1, borderColor: S.border, padding: 18 }}>
                  <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
                    <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                      <Ruler size={16} color={S.accent} weight="light" />
                      <Text style={{ fontFamily: "HankenGrotesk_600SemiBold", fontSize: 14, color: S.text }}>
                        {ru ? "Замеры тела" : "Body measurements"}
                      </Text>
                    </View>
                    <Text style={{ fontFamily: "HankenGrotesk_400Regular", fontSize: 11, color: S.muted }}>
                      {new Date(latest.logged_at).toLocaleDateString(ru ? "ru-RU" : "en-US", { day: "numeric", month: "short" })}
                    </Text>
                  </View>
                  <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
                    {filled.map(f => {
                      const val   = latest[f.key] as number;
                      const delta = first ? ((first[f.key] as number | null) != null ? Math.round((val - (first[f.key] as number)) * 10) / 10 : null) : null;
                      return (
                        <View key={f.key} style={{ backgroundColor: S.card2, borderRadius: 16, paddingHorizontal: 12, paddingVertical: 10, minWidth: 76, alignItems: "center", borderWidth: 1, borderColor: S.border }}>
                          <Text style={{ fontFamily: "Newsreader_400Regular", fontSize: 18, color: S.accent, fontVariant: ["tabular-nums"] }}>{val}</Text>
                          <Text style={{ fontFamily: "HankenGrotesk_400Regular", fontSize: 10, color: S.muted, marginTop: 2 }}>
                            {ru ? f.labelRu : f.labelEn} {ru ? "см" : "cm"}
                          </Text>
                          {delta !== null && delta !== 0 && (
                            <Text style={{ fontFamily: "HankenGrotesk_500Medium", fontSize: 10, color: delta < 0 ? S.green : S.red, marginTop: 2 }}>
                              {delta > 0 ? "+" : ""}{delta}
                            </Text>
                          )}
                        </View>
                      );
                    })}
                  </View>
                  {first && (
                    <Text style={{ fontFamily: "HankenGrotesk_400Regular", fontSize: 11, color: S.muted, marginTop: 12 }}>
                      {ru
                        ? `Прогресс с ${new Date(first.logged_at).toLocaleDateString("ru-RU", { day: "numeric", month: "short" })}`
                        : `Progress since ${new Date(first.logged_at).toLocaleDateString("en-US", { day: "numeric", month: "short" })}`}
                    </Text>
                  )}

                  {/* ── Measurement history ── */}
                  {measRows.length > 1 && (
                    <View style={{ marginTop: 16, borderTopWidth: 1, borderColor: S.border, paddingTop: 14, gap: 10 }}>
                      <TouchableOpacity
                        onPress={() => setMeasHistory(o => !o)}
                        style={{ flexDirection: "row", alignItems: "center", gap: 6 }}
                        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                      >
                        <Text style={{ fontFamily: "HankenGrotesk_500Medium", fontSize: 10, letterSpacing: 1.8, textTransform: "uppercase", color: measHistoryOpen ? S.accent : S.muted }}>
                          {ru ? "История" : "History"}
                        </Text>
                        <Text style={{ fontSize: 10, color: measHistoryOpen ? S.accent : S.muted }}>
                          {measHistoryOpen ? "▲" : "▼"}
                        </Text>
                      </TouchableOpacity>
                      {measHistoryOpen && [... measRows].reverse().slice(1, 7).map(row => {
                        const rowFilled = FIELDS.filter(f => row[f.key] != null);
                        if (rowFilled.length === 0) return null;
                        return (
                          <View key={row.id} style={{ flexDirection: "row", alignItems: "flex-start", gap: 10 }}>
                            <Text style={{ fontFamily: "HankenGrotesk_400Regular", fontSize: 12, color: S.muted, minWidth: 58, paddingTop: 3 }}>
                              {new Date(row.logged_at).toLocaleDateString(ru ? "ru-RU" : "en-US", { day: "numeric", month: "short" })}
                            </Text>
                            <View style={{ flex: 1, flexDirection: "row", flexWrap: "wrap", gap: 5 }}>
                              {rowFilled.map(f => {
                                const val    = row[f.key] as number;
                                const latVal = latest[f.key] as number | null;
                                const delta  = latVal != null ? Math.round((latVal - val) * 10) / 10 : null;
                                return (
                                  <View key={f.key} style={{ backgroundColor: S.card2, borderRadius: 8, paddingHorizontal: 8, paddingVertical: 3, borderWidth: 1, borderColor: S.border, flexDirection: "row", alignItems: "center", gap: 4 }}>
                                    <Text style={{ fontFamily: "HankenGrotesk_400Regular", fontSize: 11, color: S.muted }}>
                                      {ru ? f.labelRu : f.labelEn}
                                    </Text>
                                    <Text style={{ fontFamily: "HankenGrotesk_600SemiBold", fontSize: 11, color: S.text, fontVariant: ["tabular-nums"] }}>
                                      {val}
                                    </Text>
                                    {delta !== null && delta !== 0 && (
                                      <Text style={{ fontFamily: "HankenGrotesk_400Regular", fontSize: 10, color: delta < 0 ? S.green : S.red }}>
                                        {delta > 0 ? "+" : ""}{delta}
                                      </Text>
                                    )}
                                  </View>
                                );
                              })}
                            </View>
                          </View>
                        );
                      })}
                    </View>
                  )}
                </View>
              );
            })()}

            {/* ── Calories chart ── */}
            {calByDay.some((d) => d.value > 0) && (
              <View style={{ marginHorizontal: 22, marginBottom: 14, backgroundColor: S.card, borderRadius: 20, borderWidth: 1, borderColor: S.border, padding: 18 }}>
                <Text style={{ fontFamily: "HankenGrotesk_600SemiBold", fontSize: 14, color: S.text, marginBottom: 14 }}>{t("progress.caloriesByDay")}</Text>
                <BarChart data={calByDay} height={80} color={S.orange} S={S} formatValue={v => `${Math.round(v)} ${ru ? "ккал" : "kcal"}`} />
                {avgCalories !== null && (
                  <View style={{ flexDirection: "row", alignItems: "center", gap: 6, marginTop: 10 }}>
                    <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: S.orange }} />
                    <Text style={{ fontFamily: "HankenGrotesk_400Regular", fontSize: 11, color: S.muted }}>
                      {t("progress.avgLabel")}{" "}
                      <Text style={{ fontFamily: "HankenGrotesk_600SemiBold", color: S.text, fontVariant: ["tabular-nums"] }}>{avgCalories} {t("common.kcal")}</Text>
                    </Text>
                  </View>
                )}
              </View>
            )}

            {/* ── Water chart ── */}
            {waterByDay.some((d) => d.value > 0) && (
              <View style={{ marginHorizontal: 22, marginBottom: 14, backgroundColor: S.card, borderRadius: 20, borderWidth: 1, borderColor: S.border, padding: 18 }}>
                <Text style={{ fontFamily: "HankenGrotesk_600SemiBold", fontSize: 14, color: S.text, marginBottom: 14 }}>
                  {ru ? "Вода по дням" : "Water by day"}
                </Text>
                <BarChart data={waterByDay.map(d => ({ ...d, value: Math.round(d.value / 100) / 10 }))} height={80} color={S.water} S={S} formatValue={v => `${v.toFixed(1)} ${ru ? "л" : "L"}`} />
                {avgWaterL !== null && (
                  <View style={{ flexDirection: "row", alignItems: "center", gap: 6, marginTop: 10 }}>
                    <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: S.water }} />
                    <Text style={{ fontFamily: "HankenGrotesk_400Regular", fontSize: 11, color: S.muted }}>
                      {ru ? "Среднее" : "Avg"}{" "}
                      <Text style={{ fontFamily: "HankenGrotesk_600SemiBold", color: S.text, fontVariant: ["tabular-nums"] }}>
                        {avgWaterL.toFixed(1)} {ru ? "л/день" : "L/day"}
                      </Text>
                    </Text>
                  </View>
                )}
              </View>
            )}

            {/* ── Activity chart ── */}
            {actByDay.some((d) => d.value > 0) && (
              <View style={{ marginHorizontal: 22, marginBottom: 14, backgroundColor: S.card, borderRadius: 20, borderWidth: 1, borderColor: S.border, padding: 18 }}>
                <Text style={{ fontFamily: "HankenGrotesk_600SemiBold", fontSize: 14, color: S.text, marginBottom: 14 }}>
                  {ru ? "Активность по дням" : "Activity by day"}
                </Text>
                <BarChart data={actByDay} height={80} color={S.accent} S={S} formatValue={v => `${Math.round(v)} ${ru ? "мин" : "min"}`} />
                <View style={{ flexDirection: "row", alignItems: "center", gap: 6, marginTop: 10 }}>
                  <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: S.accent }} />
                  <Text style={{ fontFamily: "HankenGrotesk_400Regular", fontSize: 11, color: S.muted }}>
                    {ru ? "Итого" : "Total"}{" "}
                    <Text style={{ fontFamily: "HankenGrotesk_600SemiBold", color: S.text, fontVariant: ["tabular-nums"] }}>
                      {totalMinutes} {ru ? "мин" : "min"}
                    </Text>
                  </Text>
                </View>
              </View>
            )}

            {/* ── Workout history ── */}
            <View style={{ marginHorizontal: 22, backgroundColor: S.card, borderRadius: 20, borderWidth: 1, borderColor: S.border, padding: 18 }}>
              <Text style={{ fontFamily: "HankenGrotesk_600SemiBold", fontSize: 14, color: S.text, marginBottom: 14 }}>{t("progress.history")}</Text>
              {workouts.length === 0 ? (
                <View style={{ alignItems: "center", paddingVertical: 24, gap: 12 }}>
                  <View style={{ width: 52, height: 52, borderRadius: 16, backgroundColor: `${S.accent}14`, borderWidth: 1, borderColor: `${S.accent}22`, alignItems: "center", justifyContent: "center" }}>
                    <Barbell size={24} color={S.accent} weight="light" />
                  </View>
                  <Text style={{ fontFamily: "HankenGrotesk_500Medium", fontSize: 14, color: S.text, textAlign: "center" }}>
                    {ru ? "Ещё нет тренировок" : "No workouts yet"}
                  </Text>
                  <Text style={{ fontFamily: "Newsreader_400Regular_Italic", fontSize: 13, color: S.muted, textAlign: "center" }}>
                    {ru ? "Первая тренировка появится здесь" : "Your first workout will appear here"}
                  </Text>
                  <AnimatedPressable
                    onPress={() => router.push("/workout/active")}
                    style={{ backgroundColor: "#C7A86C", borderRadius: 12, paddingHorizontal: 20, paddingVertical: 10, flexDirection: "row", alignItems: "center", gap: 6 }}
                  >
                    <Text style={{ fontFamily: "HankenGrotesk_600SemiBold", fontSize: 13, color: "#0D3A35" }}>
                      {ru ? "Начать тренировку" : "Start Workout"}
                    </Text>
                    <ArrowRight size={14} color="#0D3A35" weight="bold" />
                  </AnimatedPressable>
                </View>
              ) : (
                workouts.slice(0, 6).map((w, i) => (
                  <View key={w.id} style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingVertical: 11, borderBottomWidth: i < Math.min(workouts.length, 6) - 1 ? 1 : 0, borderColor: S.border }}>
                    <View style={{ flexDirection: "row", alignItems: "center", gap: 11 }}>
                      <View style={{ width: 36, height: 36, borderRadius: 12, backgroundColor: "rgba(199,168,108,0.1)", borderWidth: 1, borderColor: "rgba(199,168,108,0.16)", alignItems: "center", justifyContent: "center" }}>
                        <Barbell size={18} color={S.accent} weight="light" />
                      </View>
                      <View>
                        <Text style={{ fontFamily: "HankenGrotesk_500Medium", fontSize: 14, color: S.text }}>
                          {displayWorkoutTitle(w.title, w.started_at, ru)}
                        </Text>
                        <Text style={{ fontFamily: "HankenGrotesk_400Regular", fontSize: 11, color: S.muted, marginTop: 2 }}>
                          {fmtDate(w.started_at)}
                        </Text>
                      </View>
                    </View>
                    {w.duration_seconds ? (
                      <Text style={{ fontFamily: "HankenGrotesk_500Medium", fontSize: 13, color: S.accent, fontVariant: ["tabular-nums"] }}>
                        {fmtDur(w.duration_seconds)}
                      </Text>
                    ) : null}
                  </View>
                ))
              )}
            </View>
          </>
        )}
      </ScrollView>
    </>
  );
}
