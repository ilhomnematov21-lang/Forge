import { useState, useCallback, useRef, useEffect } from "react";
import {
  View, Text, TouchableOpacity, ScrollView, Modal,
  ActivityIndicator, TextInput, Animated, PanResponder,
} from "react-native";
import { Alert } from "../../components/ForgeAlert";
import { useFocusEffect, router } from "expo-router";
import { useQueryClient } from "@tanstack/react-query";
import { Plus, CalendarBlank, CaretLeft, CaretRight, Drop, Coffee, ForkKnife, Moon, Cookie, Trash } from "phosphor-react-native";
import { useSettings } from "../../lib/settings-context";
import { useProfile } from "../../hooks/use-profile";
import { useFoodLogs, useWaterLogs, useDeleteFoodLog, useAddWaterLog, useDeleteWaterLog } from "../../hooks/use-nutrition-logs";
import type { FoodLog } from "../../types/database";

// ─── Date helpers ─────────────────────────────────────────────────────────────
function dateKey(d: Date) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}
function isSameDay(a: Date, b: Date) { return dateKey(a) === dateKey(b); }
function fmt(n: number) { return n.toLocaleString("en-US"); }

// ─── Calendar modal ───────────────────────────────────────────────────────────
const DOW_RU = ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"];
const DOW_EN = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"];

function CalendarModal({ selected, onSelect, onClose, S, lang }: {
  selected: Date; onSelect: (d: Date) => void; onClose: () => void; S: any; lang: "ru" | "en";
}) {
  const [viewMonth, setViewMonth] = useState(() => new Date(selected.getFullYear(), selected.getMonth(), 1));
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const year = viewMonth.getFullYear();
  const month = viewMonth.getMonth();
  const lastDay = new Date(year, month + 1, 0).getDate();
  const startOffset = (new Date(year, month, 1).getDay() + 6) % 7;
  const cells: (number | null)[] = [...Array(startOffset).fill(null), ...Array.from({ length: lastDay }, (_, i) => i + 1)];
  const canGoNext = new Date(year, month + 1, 1) <= today;
  const monthLabel = viewMonth.toLocaleDateString(lang === "ru" ? "ru-RU" : "en-US", { month: "long", year: "numeric" });
  const dow = lang === "ru" ? DOW_RU : DOW_EN;

  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose}>
      <TouchableOpacity style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.65)", justifyContent: "center", alignItems: "center" }} onPress={onClose} activeOpacity={1}>
        <TouchableOpacity activeOpacity={1} style={{ width: 320, backgroundColor: S.card, borderRadius: 24, borderWidth: 1, borderColor: S.border, padding: 20 }}>
          <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 18 }}>
            <TouchableOpacity onPress={() => setViewMonth(new Date(year, month - 1, 1))} style={{ padding: 8 }}>
              <CaretLeft size={18} color={S.textSub} weight="light" />
            </TouchableOpacity>
            <Text style={{ fontFamily: "HankenGrotesk_600SemiBold", fontSize: 15, color: S.text, textTransform: "capitalize" }}>{monthLabel}</Text>
            <TouchableOpacity onPress={() => { if (canGoNext) setViewMonth(new Date(year, month + 1, 1)); }} style={{ padding: 8, opacity: canGoNext ? 1 : 0.25 }} disabled={!canGoNext}>
              <CaretRight size={18} color={S.textSub} weight="light" />
            </TouchableOpacity>
          </View>
          <View style={{ flexDirection: "row", marginBottom: 6 }}>
            {dow.map((d) => (
              <Text key={d} style={{ flex: 1, textAlign: "center", fontFamily: "HankenGrotesk_500Medium", fontSize: 11, color: S.muted }}>{d}</Text>
            ))}
          </View>
          <View style={{ flexDirection: "row", flexWrap: "wrap" }}>
            {cells.map((day, i) => {
              if (day === null) return <View key={`e${i}`} style={{ width: "14.28%", height: 40 }} />;
              const thisDate = new Date(year, month, day);
              const isFuture = thisDate > today;
              const isToday2 = isSameDay(thisDate, today);
              const isSelected = isSameDay(thisDate, selected);
              return (
                <TouchableOpacity key={day} style={{ width: "14.28%", height: 40, alignItems: "center", justifyContent: "center" }}
                  onPress={() => { onSelect(thisDate); onClose(); }} disabled={isFuture} activeOpacity={0.7}>
                  <View style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: isSelected ? S.accent : "transparent", borderWidth: isToday2 && !isSelected ? 1.5 : 0, borderColor: S.accent, alignItems: "center", justifyContent: "center" }}>
                    <Text style={{ fontFamily: "HankenGrotesk_400Regular", fontSize: 14, color: isSelected ? "#0D3A35" : isFuture ? S.muted : S.text, fontVariant: ["tabular-nums"] }}>{day}</Text>
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>
        </TouchableOpacity>
      </TouchableOpacity>
    </Modal>
  );
}

// ─── Macro column ──────────────────────────────────────────────────────────────
function MacroColumn({ label, value, goal, barColor }: { label: string; value: number; goal: number; barColor: string }) {
  const { colors: S, lang } = useSettings();
  const ru = lang === "ru";
  const unit = ru ? "г" : "g";
  const pct = goal > 0 ? Math.min(value / goal, 1) * 100 : 0;
  return (
    <View style={{ flex: 1 }}>
      <Text style={{ fontFamily: "HankenGrotesk_500Medium", fontSize: 11, letterSpacing: 0.4, color: S.textSub }}>{label}</Text>
      <Text style={{ fontFamily: "Newsreader_400Regular", fontSize: 19, color: S.text, marginTop: 5, fontVariant: ["tabular-nums"] }}>{value}{unit}</Text>
      <View style={{ height: 4, borderRadius: 4, backgroundColor: S.border, overflow: "hidden", marginTop: 8 }}>
        <View style={{ height: 4, borderRadius: 4, width: `${pct}%`, backgroundColor: barColor }} />
      </View>
      {goal > 0 && <Text style={{ fontFamily: "HankenGrotesk_400Regular", fontSize: 10, color: S.muted, marginTop: 6 }}>{ru ? `из ${goal}${unit}` : `of ${goal}${unit}`}</Text>}
    </View>
  );
}

// ─── Meal icons ───────────────────────────────────────────────────────────────
function MealIcon({ type, color }: { type: string; color: string }) {
  if (type === "breakfast") return <Coffee size={18} color={color} weight="light" />;
  if (type === "lunch")     return <ForkKnife size={18} color={color} weight="light" />;
  if (type === "dinner")    return <Moon size={18} color={color} weight="light" />;
  return <Cookie size={18} color={color} weight="light" />;
}
const MEAL_KEYS = ["breakfast", "lunch", "dinner", "snack"] as const;
type MealKey = typeof MEAL_KEYS[number];

// ─── Water section ────────────────────────────────────────────────────────────
const WATER_GOAL = 2000;
const WATER_BTNS = [
  { labelRu: "Стакан",  labelEn: "Glass",  ml: 200 },
  { labelRu: "Кружка",  labelEn: "Mug",    ml: 300 },
  { labelRu: "Бутылка", labelEn: "Bottle", ml: 500 },
  { labelRu: "0.75л",   labelEn: "0.75L",  ml: 750 },
];

// ─── Swipeable row ────────────────────────────────────────────────────────────
function SwipeableRow({ onDelete, S, children }: { onDelete: () => void; S: any; children: React.ReactNode }) {
  const tx = useRef(new Animated.Value(0)).current;
  const panResponder = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) > 6 && Math.abs(g.dx) > Math.abs(g.dy) * 1.5 && g.dx < 0,
      onPanResponderMove: (_, g) => { if (g.dx < 0) tx.setValue(Math.max(g.dx, -90)); },
      onPanResponderRelease: (_, g) => {
        if (g.dx < -60) {
          Animated.timing(tx, { toValue: -320, duration: 180, useNativeDriver: true }).start(onDelete);
        } else {
          Animated.spring(tx, { toValue: 0, useNativeDriver: true }).start();
        }
      },
      onPanResponderTerminate: () => Animated.spring(tx, { toValue: 0, useNativeDriver: true }).start(),
    })
  ).current;

  return (
    <View style={{ overflow: "hidden" }}>
      <View style={{ position: "absolute", right: 0, top: 0, bottom: 0, width: 72, backgroundColor: S.red, alignItems: "center", justifyContent: "center" }}>
        <Trash size={18} color="#fff" weight="light" />
      </View>
      <Animated.View style={{ transform: [{ translateX: tx }] }} {...panResponder.panHandlers}>
        {children}
      </Animated.View>
    </View>
  );
}

// ─── Main screen ──────────────────────────────────────────────────────────────
export default function NutritionScreen() {
  const { colors: S, t, lang, theme } = useSettings();
  const queryClient = useQueryClient();

  const [selectedDate, setSelectedDate] = useState<Date>(() => { const d = new Date(); d.setHours(0,0,0,0); return d; });
  const [showCalendar, setShowCalendar] = useState(false);
  const [customMl, setCustomMl] = useState("");
  const [waterBarW, setWaterBarW] = useState(0);
  const waterAnimPx = useRef(new Animated.Value(0)).current;
  const dropScale   = useRef(new Animated.Value(1)).current;

  const today = new Date(); today.setHours(0, 0, 0, 0);
  const isToday = isSameDay(selectedDate, today);
  const ru = lang === "ru";

  // ── Queries ──
  const { data: profile }                              = useProfile();
  const { data: logs = [],      isLoading: logsLoading } = useFoodLogs(selectedDate);
  const { data: waterLogs = [], isLoading: waterLoading } = useWaterLogs(selectedDate);

  // ── Mutations ──
  const addWaterMutation    = useAddWaterLog();
  const deleteWaterMutation = useDeleteWaterLog();
  const deleteFoodMutation  = useDeleteFoodLog();

  const loading = logsLoading || waterLoading;

  // ── Focus refetch ──
  useFocusEffect(useCallback(() => {
    queryClient.invalidateQueries({ queryKey: ["food_logs"] });
    queryClient.invalidateQueries({ queryKey: ["water_logs"] });
  }, [queryClient]));

  function prevDay() { setSelectedDate(d => { const n = new Date(d); n.setDate(n.getDate() - 1); return n; }); }
  function nextDay() { if (!isToday) setSelectedDate(d => { const n = new Date(d); n.setDate(n.getDate() + 1); return n; }); }

  function addWater(ml: number) {
    addWaterMutation.mutate(
      { amount_ml: ml, logged_at: new Date().toISOString() },
      {
        onError: (err: any) =>
          Alert.alert(ru ? "Ошибка" : "Error", err?.message ?? String(err)),
      },
    );
    Animated.sequence([
      Animated.spring(dropScale, { toValue: 1.55, useNativeDriver: true, speed: 40, bounciness: 14 }),
      Animated.spring(dropScale, { toValue: 1,    useNativeDriver: true, speed: 18, bounciness: 6  }),
    ]).start();
  }
  function undoLastWater() {
    if (waterLogs.length === 0) return;
    const last = waterLogs[waterLogs.length - 1];
    deleteWaterMutation.mutate(last.id, {
      onError: (err: any) =>
        Alert.alert(ru ? "Ошибка" : "Error", err?.message ?? String(err)),
    });
  }
  function handleCustomAdd() {
    const ml = parseInt(customMl);
    if (!ml || ml < 1 || ml > 5000) { Alert.alert(ru ? "Введи 1–5000 мл" : "Enter 1–5000 ml"); return; }
    addWater(ml); setCustomMl("");
  }

  // ── Derived ──
  const dailyGoal    = profile?.daily_calories_goal ?? null;
  const goal         = dailyGoal ?? 0;
  const consumed     = logs.reduce((s, l) => s + l.calories, 0);
  const protein      = Math.round(logs.reduce((s, l) => s + (l.protein_g ?? 0), 0));
  const fat          = Math.round(logs.reduce((s, l) => s + (l.fat_g ?? 0), 0));
  const carbs        = Math.round(logs.reduce((s, l) => s + (l.carbs_g ?? 0), 0));
  const remaining    = Math.max(goal - consumed, 0);
  const proteinGoal  = goal > 0 ? Math.round(goal * 0.30 / 4) : 0;
  const fatGoal      = goal > 0 ? Math.round(goal * 0.25 / 9) : 0;
  const carbsGoal    = goal > 0 ? Math.round(goal * 0.45 / 4) : 0;
  const waterConsumed = waterLogs.reduce((s, l) => s + l.amount_ml, 0);
  const waterPct     = Math.min(waterConsumed / WATER_GOAL, 1);
  const logsByMeal   = (k: MealKey) => logs.filter(l => l.meal_type === k);
  const waterAdding  = addWaterMutation.isPending;

  // ── Water bar animation ──
  useEffect(() => {
    if (waterBarW === 0) return;
    Animated.spring(waterAnimPx, {
      toValue: waterPct * waterBarW,
      useNativeDriver: false,
      tension: 60,
      friction: 8,
    }).start();
  }, [waterPct, waterBarW]);

  const dateLabel = isToday
    ? (ru ? "Сегодня" : "Today")
    : selectedDate.toLocaleDateString(ru ? "ru-RU" : "en-US", { day: "numeric", month: "long" });

  return (
    <>
      <ScrollView
        style={{ flex: 1, backgroundColor: S.bg }}
        contentContainerStyle={{ paddingTop: 58, paddingHorizontal: 22, paddingBottom: 40, gap: 16 }}
        showsVerticalScrollIndicator={false}
      >
        {/* ── Header ── */}
        <View>
          <Text style={{ fontFamily: "HankenGrotesk_500Medium", fontSize: 10, letterSpacing: 2.2, textTransform: "uppercase", color: S.muted }}>
            {dateLabel}
          </Text>
          <Text style={{ fontFamily: "Newsreader_400Regular", fontSize: 28, lineHeight: 31, color: S.text, letterSpacing: -0.3, marginTop: 9 }}>
            {ru ? "Питание сегодня" : "Today's Fuel"}
          </Text>
        </View>

        {/* ── Date navigator ── */}
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
          <TouchableOpacity onPress={prevDay} style={{ width: 40, height: 40, borderRadius: 12, backgroundColor: S.card, borderWidth: 1, borderColor: S.border, alignItems: "center", justifyContent: "center" }}>
            <CaretLeft size={16} color={S.textSub} weight="light" />
          </TouchableOpacity>
          <TouchableOpacity onPress={() => setShowCalendar(true)} style={{ flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, backgroundColor: S.card, borderRadius: 12, borderWidth: 1, borderColor: S.border, height: 40 }}>
            <CalendarBlank size={15} color={isToday ? S.accent : S.textSub} weight="light" />
            <Text style={{ fontFamily: "HankenGrotesk_500Medium", fontSize: 14, color: isToday ? S.accent : S.text }}>{dateLabel}</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={nextDay} disabled={isToday} style={{ width: 40, height: 40, borderRadius: 12, backgroundColor: S.card, borderWidth: 1, borderColor: S.border, alignItems: "center", justifyContent: "center", opacity: isToday ? 0.25 : 1 }}>
            <CaretRight size={16} color={S.textSub} weight="light" />
          </TouchableOpacity>
        </View>

        {/* ── AI Meal Plan link ── */}
        <TouchableOpacity activeOpacity={0.85} onPress={() => router.push("/nutrition/meal-plan" as any)}
          style={{ backgroundColor: S.card, borderRadius: 20, borderWidth: 1, borderColor: S.border, padding: 16, flexDirection: "row", alignItems: "center", gap: 14 }}>
          <View style={{ width: 36, height: 36, borderRadius: 12, backgroundColor: "rgba(199,168,108,0.1)", borderWidth: 1, borderColor: "rgba(199,168,108,0.16)", alignItems: "center", justifyContent: "center" }}>
            <CalendarBlank size={18} color={S.accent} weight="light" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={{ fontFamily: "HankenGrotesk_600SemiBold", fontSize: 14, color: S.text }}>{ru ? "AI Меню на неделю" : "AI Weekly Plan"}</Text>
            <Text style={{ fontFamily: "HankenGrotesk_400Regular", fontSize: 12, color: S.muted, marginTop: 2 }}>{ru ? "КБЖУ · план питания" : "Macros · meal plan"}</Text>
          </View>
          <CaretRight size={15} color={S.muted} weight="light" />
        </TouchableOpacity>

        {/* ── Energy summary card ── */}
        {loading ? (
          <View style={{ backgroundColor: S.card, borderRadius: 20, padding: 20, borderWidth: 1, borderColor: S.border, alignItems: "center" }}>
            <ActivityIndicator color={S.accent} />
          </View>
        ) : dailyGoal === null ? (
          <TouchableOpacity onPress={() => router.push("/profile/edit")}
            style={{ backgroundColor: S.card, borderRadius: 20, padding: 20, borderWidth: 1, borderColor: S.border }}>
            <Text style={{ fontFamily: "HankenGrotesk_400Regular", fontSize: 14, color: S.muted, textAlign: "center" }}>
              {ru ? "Задай цель калорий в профиле →" : "Set calorie goal in profile →"}
            </Text>
          </TouchableOpacity>
        ) : (
          <View style={{ backgroundColor: S.card, borderRadius: 20, padding: 20, borderWidth: 1, borderColor: S.border, shadowColor: "#000", shadowOffset: { width: 0, height: 14 }, shadowOpacity: 0.22, shadowRadius: 34, elevation: 8 }}>
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "flex-end", gap: 12, marginBottom: 20 }}>
              <View>
                <Text style={{ fontFamily: "HankenGrotesk_500Medium", fontSize: 10, letterSpacing: 1.8, textTransform: "uppercase", color: S.muted }}>
                  {ru ? "Потреблено" : "Energy intake"}
                </Text>
                <Text style={{ fontFamily: "Newsreader_400Regular", fontSize: 32, lineHeight: 34, color: S.text, marginTop: 7, fontVariant: ["tabular-nums"] }} numberOfLines={1}>
                  {fmt(consumed)}
                  <Text style={{ fontFamily: "HankenGrotesk_400Regular", fontSize: 14, color: S.muted }}>{" "}/ {fmt(goal)} {ru ? "ккал" : "kcal"}</Text>
                </Text>
              </View>
              <View style={{ alignItems: "flex-end" }}>
                <Text style={{ fontFamily: "Newsreader_400Regular", fontSize: 20, color: S.accent, fontVariant: ["tabular-nums"] }}>{fmt(remaining)}</Text>
                <Text style={{ fontFamily: "HankenGrotesk_500Medium", fontSize: 9, letterSpacing: 1.4, textTransform: "uppercase", color: S.muted }}>
                  {ru ? "ккал осталось" : "kcal left"}
                </Text>
              </View>
            </View>
            <View style={{ flexDirection: "row", gap: 16 }}>
              <MacroColumn label={ru ? "Белки" : "Protein"} value={protein} goal={proteinGoal} barColor={S.protein} />
              <MacroColumn label={ru ? "Углеводы" : "Carbs"}  value={carbs}   goal={carbsGoal}   barColor={S.carbs} />
              <MacroColumn label={ru ? "Жиры" : "Fat"}        value={fat}     goal={fatGoal}     barColor={S.fat} />
            </View>
          </View>
        )}

        {/* ── Water card ── */}
        {!loading && (
          <View style={{ borderRadius: 20, borderWidth: 1, borderColor: `${S.water}44`, shadowColor: "#000", shadowOffset: { width: 0, height: 10 }, shadowOpacity: 0.18, shadowRadius: 26, elevation: 4, overflow: "hidden" }}>
            <View style={{ position: "absolute", left: 0, right: 0, top: 0, bottom: 0, backgroundColor: S.card }} />
            <View style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: `${waterPct * 100}%`, backgroundColor: theme === "dark" ? `${S.green}14` : `${S.accent}16` }} />
            <View style={{ padding: 18 }}>
              <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 12 }}>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
                  <View style={{ width: 36, height: 36, borderRadius: 12, backgroundColor: `${S.water}18`, borderWidth: 1, borderColor: `${S.water}33`, alignItems: "center", justifyContent: "center" }}>
                    <Animated.View style={{ transform: [{ scale: dropScale }] }}>
                      <Drop size={18} color={S.water} weight="light" />
                    </Animated.View>
                  </View>
                  <View>
                    <Text style={{ fontFamily: "HankenGrotesk_600SemiBold", fontSize: 15, color: S.text }}>{ru ? "Вода" : "Water"}</Text>
                    <Text style={{ fontFamily: "HankenGrotesk_400Regular", fontSize: 11, color: S.muted, marginTop: 2 }}>
                      {(waterConsumed / 1000).toFixed(2)} / {WATER_GOAL / 1000} л
                    </Text>
                  </View>
                </View>
                <Text style={{ fontFamily: "Newsreader_400Regular", fontSize: 20, color: S.water, fontVariant: ["tabular-nums"] }}>
                  {Math.round(waterPct * 100)}%
                </Text>
              </View>
              <View
                style={{ height: 4, borderRadius: 4, backgroundColor: S.border, overflow: "hidden", marginBottom: 14 }}
                onLayout={e => setWaterBarW(e.nativeEvent.layout.width)}
              >
                <Animated.View style={{ height: 4, borderRadius: 4, width: waterAnimPx, backgroundColor: S.water }} />
              </View>
              {isToday && (
                <>
                  <View style={{ flexDirection: "row", gap: 8, marginBottom: 10 }}>
                    {WATER_BTNS.map(btn => (
                      <TouchableOpacity key={btn.ml}
                        style={{ flex: 1, backgroundColor: `${S.water}18`, borderRadius: 12, borderWidth: 1, borderColor: `${S.water}33`, paddingVertical: 10, alignItems: "center" }}
                        onPress={() => addWater(btn.ml)} disabled={waterAdding}>
                        <Text style={{ fontFamily: "HankenGrotesk_600SemiBold", fontSize: 12, color: S.water }}>+{btn.ml}</Text>
                        <Text style={{ fontFamily: "HankenGrotesk_400Regular", fontSize: 10, color: S.muted, marginTop: 2 }}>{ru ? btn.labelRu : btn.labelEn}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                  <View style={{ flexDirection: "row", gap: 8 }}>
                    <TextInput
                      style={{ flex: 1, backgroundColor: S.card2, borderWidth: 1, borderColor: `${S.water}33`, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10, fontFamily: "HankenGrotesk_400Regular", fontSize: 14, color: S.text }}
                      placeholder={ru ? "мл вручную..." : "ml custom..."}
                      placeholderTextColor={S.muted}
                      keyboardType="number-pad"
                      value={customMl}
                      onChangeText={setCustomMl}
                      returnKeyType="done"
                      onSubmitEditing={handleCustomAdd}
                    />
                    {waterLogs.length > 0 && (
                      <TouchableOpacity onPress={undoLastWater} style={{ backgroundColor: S.card2, borderRadius: 12, borderWidth: 1, borderColor: S.border, paddingHorizontal: 14, justifyContent: "center" }}>
                        <Text style={{ fontFamily: "HankenGrotesk_500Medium", fontSize: 12, color: S.muted }}>↩</Text>
                      </TouchableOpacity>
                    )}
                  </View>
                </>
              )}
            </View>
          </View>
        )}

        {/* ── Meal cards ── */}
        {!loading && MEAL_KEYS.map((key) => {
          const mealLogs = logsByMeal(key);
          const mealCals = mealLogs.reduce((s, l) => s + l.calories, 0);
          return (
            <View key={key} style={{ backgroundColor: S.card, borderRadius: 20, padding: 18, borderWidth: 1, borderColor: S.border, shadowColor: "#000", shadowOffset: { width: 0, height: 10 }, shadowOpacity: 0.18, shadowRadius: 26, elevation: 4 }}>
              <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10 }}>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 11 }}>
                  <View style={{ width: 36, height: 36, borderRadius: 12, backgroundColor: "rgba(199,168,108,0.1)", borderWidth: 1, borderColor: "rgba(199,168,108,0.16)", alignItems: "center", justifyContent: "center" }}>
                    <MealIcon type={key} color={S.accent} />
                  </View>
                  <View>
                    <Text style={{ fontFamily: "HankenGrotesk_600SemiBold", fontSize: 15, color: S.text, letterSpacing: -0.01 }}>
                      {t(`nutrition.${key}` as any)}
                    </Text>
                  </View>
                </View>
                <Text style={{ fontFamily: "HankenGrotesk_500Medium", fontSize: 13, color: S.muted, fontVariant: ["tabular-nums"] }}>
                  {mealCals > 0 ? `${mealCals} ${ru ? "ккал" : "kcal"}` : ""}
                </Text>
              </View>

              {mealLogs.length > 0 && (
                <View style={{ marginTop: 8 }}>
                  {mealLogs.map((log) => (
                    <SwipeableRow key={log.id} onDelete={() => deleteFoodMutation.mutate(log.id)} S={S}>
                      <View style={{ flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 11, borderTopWidth: 1, borderColor: S.border, backgroundColor: S.card }}>
                        <View style={{ flex: 1, minWidth: 0 }}>
                          <Text style={{ fontFamily: "HankenGrotesk_500Medium", fontSize: 14, color: S.text }} numberOfLines={1}>{log.food_name}</Text>
                          <Text style={{ fontFamily: "HankenGrotesk_400Regular", fontSize: 10.5, letterSpacing: 0.8, color: S.muted, marginTop: 3, fontVariant: ["tabular-nums"] }}>
                            {ru
                              ? `Б ${log.protein_g ?? 0}   У ${log.carbs_g ?? 0}   Ж ${log.fat_g ?? 0}`
                              : `P ${log.protein_g ?? 0}   C ${log.carbs_g ?? 0}   F ${log.fat_g ?? 0}`}
                          </Text>
                        </View>
                        <Text style={{ fontFamily: "HankenGrotesk_500Medium", fontSize: 14, color: S.textSub, fontVariant: ["tabular-nums"] }}>
                          {log.calories}<Text style={{ fontSize: 10, color: S.muted }}> {ru ? "ккал" : "kcal"}</Text>
                        </Text>
                      </View>
                    </SwipeableRow>
                  ))}
                </View>
              )}

              {mealLogs.length === 0 && (
                <View style={{ marginTop: 12, paddingTop: 14, borderTopWidth: 1, borderColor: S.border, flexDirection: "row", alignItems: "center", gap: 10 }}>
                  <Text style={{ fontFamily: "Newsreader_400Regular_Italic", fontSize: 13, color: S.muted, flex: 1 }}>
                    {ru ? "Пусто — добавь первый продукт" : "Empty — add your first food"}
                  </Text>
                </View>
              )}

              {isToday && (
                <TouchableOpacity
                  activeOpacity={0.85}
                  onPress={() => router.push({ pathname: "/nutrition/add", params: { meal_type: key } })}
                  style={{ marginTop: 13, height: 42, borderWidth: 1, borderColor: S.border, backgroundColor: "transparent", borderRadius: 12, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 7 }}
                >
                  <Plus size={15} color={S.muted} weight="light" />
                  <Text style={{ fontFamily: "HankenGrotesk_500Medium", fontSize: 13, color: S.muted, letterSpacing: 0.3 }}>
                    {ru ? "Добавить еду" : "Add food"}
                  </Text>
                </TouchableOpacity>
              )}
            </View>
          );
        })}

        {isToday && !loading && logs.length > 0 && (
          <Text style={{ fontFamily: "HankenGrotesk_400Regular", fontSize: 11, textAlign: "center", color: S.muted }}>
            {ru ? "Смахни влево для удаления" : "Swipe left to delete"}
          </Text>
        )}
      </ScrollView>

      {showCalendar && (
        <CalendarModal selected={selectedDate} onSelect={setSelectedDate} onClose={() => setShowCalendar(false)} S={S} lang={lang as "ru" | "en"} />
      )}
    </>
  );
}
