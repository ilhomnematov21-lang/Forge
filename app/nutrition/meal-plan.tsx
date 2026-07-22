import { useState, useCallback, useEffect } from "react";
import {
  View, Text, ScrollView, TouchableOpacity,
  TextInput, ActivityIndicator,
} from "react-native";
import { Alert } from "../../components/ForgeAlert";
import { GeneratingOverlay } from "../../components/GeneratingOverlay";
import { Stack, useFocusEffect } from "expo-router";
import { SunHorizon, Sun, Moon, Cookie, CalendarCheck, Sparkle, ForkKnife, ArrowsClockwise, Plus, Trash, type Icon } from "phosphor-react-native";
import { useSettings } from "../../lib/settings-context";
import { supabase } from "../../lib/supabase";
import { logger } from "../../lib/logger";
import { edgeErrorBody, isTransientInvokeError } from "../../lib/edge-error";
import { useAiRemaining } from "../../hooks/use-ai-remaining";

const DAILY_LIMIT = 5;
const MAX_PLANS = 3;

type Macros = { calories: number; protein: number; fat: number; carbs: number };
type Meal = {
  type:        string;
  name:        string;
  ingredients: string[];
  steps?:      string[];
  nutrition:   Macros;
};
type DayPlan = {
  day:       number;
  day_name:  string;
  meals:     Meal[];
  day_total: Macros;
};
type Plan = {
  plan: DayPlan[];
};
interface PlanRow {
  id:       string;
  label:    string;
  calories: number;
  goal:     "lose_weight" | "gain_muscle" | "maintain";
  plan:     Plan;
}

type PhosphorIcon = Icon;

const MEAL_ICONS: Record<string, PhosphorIcon> = {
  breakfast: SunHorizon,
  lunch:     Sun,
  dinner:    Moon,
  snack:     Cookie,
};

const GOAL_OPTIONS = [
  { key: "lose_weight", ru: "Похудение",   en: "Weight Loss"  },
  { key: "gain_muscle", ru: "Набор мышц",  en: "Muscle Gain"  },
  { key: "maintain",    ru: "Поддержание", en: "Stay Fit"     },
] as const;

function sumMacros(meals: Meal[]): Macros {
  return meals.reduce((acc, m) => ({
    calories: acc.calories + m.nutrition.calories,
    protein:  acc.protein + m.nutrition.protein,
    fat:      acc.fat + m.nutrition.fat,
    carbs:    acc.carbs + m.nutrition.carbs,
  }), { calories: 0, protein: 0, fat: 0, carbs: 0 });
}

// Защита от испорченного ответа: если Content-Type у edge-функции по какой-то
// причине не application/json, supabase-js вернёт сырую JSON-строку вместо
// объекта — без этой распаковки она молча утекает в БД/state как строка и
// роняет рендер при первом же обращении к вложенным полям (.plan.plan и т.д.)
function parseIfString<T>(v: T | string): T {
  return typeof v === "string" ? (JSON.parse(v) as T) : v;
}

async function callMealPlan(body: Record<string, unknown>): Promise<any> {
  let { data, error } = await supabase.functions.invoke("ai-meal-plan", { body });
  if (isTransientInvokeError(error)) {
    ({ data, error } = await supabase.functions.invoke("ai-meal-plan", { body }));
  }
  if (error) {
    const errBody = await edgeErrorBody(error);
    if (errBody?.error === "Daily limit reached") throw new Error(`LIMIT:${errBody.limit}`);
    throw new Error(errBody?.error ?? error.message);
  }
  data = parseIfString(data);
  if (data?.error) {
    if (data.error === "Daily limit reached") throw new Error(`LIMIT:${data.limit}`);
    throw new Error(data.error);
  }
  return data;
}

async function getUserId(): Promise<string | null> {
  const { data: { user } } = await supabase.auth.getUser();
  return user?.id ?? null;
}

async function deactivateOthers(userId: string) {
  await supabase.from("meal_plans").update({ is_active: false }).eq("user_id", userId).eq("is_active", true);
}

function MacroRow({ n, S, ru }: { n: Macros; S: any; ru: boolean }) {
  return (
    <View style={{ flexDirection: "row", gap: 6, marginTop: 8 }}>
      {[
        { v: n.calories, label: ru ? "ккал" : "kcal", color: S.orange  },
        { v: n.protein,  label: ru ? "Б"    : "P",    color: S.protein },
        { v: n.fat,      label: ru ? "Ж"    : "F",    color: S.fat     },
        { v: n.carbs,    label: ru ? "У"    : "C",    color: S.carbs   },
      ].map(({ v, label, color }) => (
        <View key={label} style={{ flex: 1, backgroundColor: color + "18", borderRadius: 8, paddingVertical: 6, alignItems: "center", borderWidth: 1, borderColor: color + "33" }}>
          <Text style={{ color, fontWeight: "800", fontSize: 13, fontVariant: ["tabular-nums"] }}>{v}</Text>
          <Text style={{ color, fontSize: 9, marginTop: 1 }}>{label}</Text>
        </View>
      ))}
    </View>
  );
}

function DayCard({
  day, S, ru, onRegenerateDay, onRegenerateMeal, regeneratingDay, regeneratingMealIndex,
}: {
  day: DayPlan; S: any; ru: boolean;
  onRegenerateDay: () => void;
  onRegenerateMeal: (mealIndex: number) => void;
  regeneratingDay: boolean;
  regeneratingMealIndex: number | null;
}) {
  const [open, setOpen] = useState(false);
  const [expandedMeal, setExpandedMeal] = useState<number | null>(null);
  return (
    <View style={{ backgroundColor: S.card, borderRadius: 20, borderWidth: 1, borderColor: S.border, marginBottom: 10, overflow: "hidden" }}>
      <TouchableOpacity
        onPress={() => setOpen(v => !v)}
        activeOpacity={0.8}
        style={{ padding: 16, flexDirection: "row", alignItems: "center", gap: 12 }}
      >
        <View style={{ width: 42, height: 42, borderRadius: 12, backgroundColor: S.accent + "22", alignItems: "center", justifyContent: "center" }}>
          <Text style={{ color: S.accent, fontWeight: "800", fontSize: 16 }}>{day.day}</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={{ color: S.text, fontWeight: "700", fontSize: 16 }}>{day.day_name}</Text>
          <Text style={{ color: S.muted, fontSize: 12, marginTop: 2 }}>
            {day.day_total.calories} {ru ? "ккал" : "kcal"} · {day.meals.length} {ru ? "приёма" : "meals"}
          </Text>
        </View>
        <TouchableOpacity
          onPress={onRegenerateDay}
          disabled={regeneratingDay}
          hitSlop={8}
          style={{ padding: 6, marginRight: 4 }}
        >
          {regeneratingDay
            ? <ActivityIndicator size="small" color={S.muted} />
            : <ArrowsClockwise size={18} color={S.muted} weight="light" />}
        </TouchableOpacity>
        <Text style={{ color: S.muted, fontSize: 18 }}>{open ? "▲" : "▼"}</Text>
      </TouchableOpacity>

      {open && (
        <View style={{ borderTopWidth: 1, borderColor: S.border, padding: 14, gap: 12 }}>
          {day.meals.map((meal, i) => {
            const hasSteps = (meal.steps?.length ?? 0) > 0;
            const stepsOpen = expandedMeal === i;
            return (
            <View key={i} style={{ gap: 4 }}>
              <TouchableOpacity
                activeOpacity={hasSteps ? 0.7 : 1}
                disabled={!hasSteps}
                onPress={() => setExpandedMeal(v => v === i ? null : i)}
                style={{ flexDirection: "row", alignItems: "center", gap: 8 }}
              >
                {(() => { const MealIcon = MEAL_ICONS[meal.type] ?? ForkKnife; return <MealIcon size={18} color={S.accent} weight="light" />; })()}
                <Text style={{ color: S.text, fontWeight: "700", fontSize: 15, flex: 1 }}>{meal.name}</Text>
                {hasSteps && (
                  <Text style={{ color: S.muted, fontSize: 12 }}>{stepsOpen ? "▲" : "▼"}</Text>
                )}
                <TouchableOpacity
                  onPress={() => onRegenerateMeal(i)}
                  disabled={regeneratingMealIndex === i}
                  hitSlop={8}
                  style={{ padding: 4 }}
                >
                  {regeneratingMealIndex === i
                    ? <ActivityIndicator size="small" color={S.muted} />
                    : <ArrowsClockwise size={15} color={S.muted} weight="light" />}
                </TouchableOpacity>
              </TouchableOpacity>
              {meal.ingredients?.length > 0 && (
                <Text style={{ color: S.muted, fontSize: 12, marginLeft: 26 }}>
                  {meal.ingredients.join("  ·  ")}
                </Text>
              )}
              {stepsOpen && hasSteps && (
                <View style={{ marginLeft: 26, marginTop: 4, gap: 6 }}>
                  {meal.steps!.map((step, si) => (
                    <View key={si} style={{ flexDirection: "row", gap: 8 }}>
                      <View style={{ width: 18, height: 18, borderRadius: 9, backgroundColor: S.accent + "22", alignItems: "center", justifyContent: "center", marginTop: 1 }}>
                        <Text style={{ color: S.accent, fontSize: 10, fontWeight: "800" }}>{si + 1}</Text>
                      </View>
                      <Text style={{ color: S.textSub, fontSize: 12, lineHeight: 17, flex: 1 }}>{step}</Text>
                    </View>
                  ))}
                </View>
              )}
              <View style={{ flexDirection: "row", gap: 8, marginLeft: 26 }}>
                {[
                  { v: meal.nutrition.calories, label: ru ? "ккал" : "kcal", color: S.orange  },
                  { v: meal.nutrition.protein,  label: ru ? "Б" : "P",       color: S.protein },
                  { v: meal.nutrition.fat,      label: ru ? "Ж" : "F",       color: S.fat     },
                  { v: meal.nutrition.carbs,    label: ru ? "У" : "C",       color: S.carbs   },
                ].map(({ v, label, color }) => (
                  <View key={label} style={{ flexDirection: "row", gap: 3, alignItems: "center" }}>
                    <Text style={{ color, fontWeight: "700", fontSize: 12, fontVariant: ["tabular-nums"] }}>{v}</Text>
                    <Text style={{ color, fontSize: 10 }}>{label}</Text>
                  </View>
                ))}
              </View>
              {i < day.meals.length - 1 && <View style={{ height: 1, backgroundColor: S.border, marginTop: 6 }} />}
            </View>
            );
          })}

          {/* Day total */}
          <View style={{ borderTopWidth: 1, borderColor: S.border, paddingTop: 10 }}>
            <Text style={{ color: S.muted, fontSize: 11, fontWeight: "700", letterSpacing: 1, textTransform: "uppercase", marginBottom: 4 }}>
              {ru ? "Итого за день" : "Day total"}
            </Text>
            <MacroRow n={day.day_total} S={S} ru={ru} />
          </View>
        </View>
      )}
    </View>
  );
}

function PlanTabs({
  plans, activeId, onSwitch, onAdd, S, canAdd,
}: {
  plans: PlanRow[]; activeId: string | null;
  onSwitch: (id: string) => void; onAdd: () => void;
  S: any; canAdd: boolean;
}) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 16, gap: 8, alignItems: "center" }} style={{ marginTop: 12, marginBottom: 4 }}>
      {plans.map((p) => {
        const active = p.id === activeId;
        return (
          <TouchableOpacity
            key={p.id}
            onPress={() => onSwitch(p.id)}
            style={{
              paddingHorizontal: 16, paddingVertical: 9, borderRadius: 14,
              backgroundColor: active ? S.accent + "22" : S.card,
              borderWidth: 1, borderColor: active ? S.accent : S.border,
            }}
          >
            <Text style={{ color: active ? S.accent : S.muted, fontWeight: "700", fontSize: 13 }}>{p.label}</Text>
          </TouchableOpacity>
        );
      })}
      {canAdd && (
        <TouchableOpacity
          onPress={onAdd}
          style={{
            width: 36, height: 36, borderRadius: 14,
            alignItems: "center", justifyContent: "center",
            backgroundColor: S.card, borderWidth: 1, borderColor: S.border, borderStyle: "dashed",
          }}
        >
          <Plus size={17} color={S.muted} weight="light" />
        </TouchableOpacity>
      )}
    </ScrollView>
  );
}

export default function MealPlanScreen() {
  const { colors: S, lang } = useSettings();
  const ru = lang === "ru";

  const [calories, setCalories] = useState("");
  const [goal,     setGoal]     = useState<"lose_weight" | "gain_muscle" | "maintain">("maintain");
  const [loading,  setLoading]  = useState(false);
  const [plans,    setPlans]    = useState<PlanRow[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [initialLoadDone, setInitialLoadDone] = useState(false);
  const [regeneratingDayIndex, setRegeneratingDayIndex] = useState<number | null>(null);
  const [regeneratingMeal, setRegeneratingMeal] = useState<{ day: number; meal: number } | null>(null);
  const { remaining, refresh: refreshRemaining } = useAiRemaining("ai-meal-plan", DAILY_LIMIT);

  const activePlan = plans.find(p => p.id === activeId) ?? null;

  // Загружаем все сохранённые меню при первом открытии экрана. Обёрнуто в
  // try/finally — если хоть одна запись повреждена (JSON.parse бросает), это
  // раньше оставляло initialLoadDone=false навсегда и экран зависал пустым,
  // не показывая ни форму создания, ни план.
  useEffect(() => {
    (async () => {
      try {
        const userId = await getUserId();
        if (!userId) return;
        const { data } = await supabase
          .from("meal_plans")
          .select("id, label, calories, goal, plan, is_active")
          .eq("user_id", userId)
          .order("created_at", { ascending: true });
        if (!data || data.length === 0) { setCreating(true); return; }

        const rows: PlanRow[] = [];
        for (const r of data) {
          const wasString = typeof r.plan === "string";
          let plan: Plan;
          try {
            plan = parseIfString<Plan>(r.plan as unknown as string | Plan);
          } catch (err) {
            // Запись невосстановимо испорчена (обрезанный/невалидный JSON из
            // старого бага) — не блокируем весь экран, просто удаляем её.
            logger.warn("meal-plan", "dropping corrupted plan row", { id: r.id, error: String(err) });
            supabase.from("meal_plans").delete().eq("id", r.id).then(() => {});
            continue;
          }
          if (wasString) {
            // Валидный JSON, но сохранённый как строка, а не объект — чиним
            // на месте, чтобы не парсить заново при каждом открытии экрана.
            supabase.from("meal_plans").update({ plan }).eq("id", r.id).then(() => {});
          }
          rows.push({ id: r.id, label: r.label ?? "Неделя 1", calories: r.calories, goal: r.goal as PlanRow["goal"], plan });
        }

        if (rows.length === 0) { setCreating(true); return; }
        setPlans(rows);
        const activeIds = new Set(data.filter((r) => r.is_active).map((r) => r.id));
        const active = rows.find(r => activeIds.has(r.id)) ?? rows[0];
        setActiveId(active.id);
        setCalories(String(active.calories));
        setGoal(active.goal);
      } finally {
        setInitialLoadDone(true);
      }
    })();
  }, []);

  // Pre-fill calories from profile (только для формы создания)
  useFocusEffect(useCallback(() => {
    if (!creating || calories) return;
    (async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      const { data } = await supabase.from("profiles").select("daily_calories_goal,goal").eq("id", user.id).single();
      if (data?.daily_calories_goal) setCalories(String(data.daily_calories_goal));
      if (data?.goal && ["lose_weight","gain_muscle","maintain"].includes(data.goal)) setGoal(data.goal as "lose_weight" | "gain_muscle" | "maintain");
    })();
  }, [creating, calories]));

  function handleAiError(e: any) {
    const msg: string = e?.message ?? String(e);
    if (!msg.startsWith("LIMIT:")) logger.warn("meal-plan", "AI call failed", { error: msg });
    if (msg.startsWith("LIMIT:")) {
      Alert.alert(
        ru ? "Лимит исчерпан" : "Daily limit",
        ru ? `Сегодня доступно ${msg.slice(6)} генераций. Приходи завтра!` : `You've used ${msg.slice(6)} plans today. Come back tomorrow!`,
      );
    } else {
      Alert.alert(ru ? "Ошибка" : "Error", msg);
    }
  }

  async function updatePlanRow(id: string, newPlan: Plan) {
    await supabase.from("meal_plans").update({ plan: newPlan, updated_at: new Date().toISOString() }).eq("id", id);
  }

  async function generate() {
    const kcal = parseInt(calories, 10);
    if (!kcal || kcal < 500 || kcal > 10000) {
      Alert.alert(ru ? "Ошибка" : "Error", ru ? "Введи корректные калории (500–10000)" : "Enter valid calories (500–10000)");
      return;
    }

    setLoading(true);
    try {
      const data = await callMealPlan({ action: "generate", calories: kcal, goal, lang });
      const userId = await getUserId();
      if (!userId) return;
      const label = ru ? `Неделя ${plans.length + 1}` : `Week ${plans.length + 1}`;
      await deactivateOthers(userId);
      const { data: inserted, error } = await supabase
        .from("meal_plans")
        .insert({ user_id: userId, calories: kcal, goal, lang, plan: data, label, is_active: true })
        .select("id, label, calories, goal, plan")
        .single();
      if (error || !inserted) throw new Error(error?.message ?? "insert failed");
      const row: PlanRow = {
        id: inserted.id, label: inserted.label, calories: inserted.calories,
        goal: inserted.goal as PlanRow["goal"], plan: inserted.plan as unknown as Plan,
      };
      setPlans(prev => [...prev, row]);
      setActiveId(row.id);
      setCreating(false);
      refreshRemaining();
    } catch (e: any) {
      handleAiError(e);
    } finally {
      setLoading(false);
    }
  }

  async function switchTo(id: string) {
    if (id === activeId) return;
    const target = plans.find(p => p.id === id);
    setActiveId(id);
    setCreating(false);
    if (target) { setCalories(String(target.calories)); setGoal(target.goal); }
    const userId = await getUserId();
    if (!userId) return;
    await deactivateOthers(userId);
    await supabase.from("meal_plans").update({ is_active: true }).eq("id", id);
  }

  function startCreatingNew() {
    setCalories("");
    setGoal("maintain");
    setCreating(true);
  }

  function deletePlan(id: string) {
    Alert.alert(
      ru ? "Удалить меню?" : "Delete plan?",
      ru ? "Это действие нельзя отменить" : "This can't be undone",
      [
        { text: ru ? "Отмена" : "Cancel", style: "cancel" },
        {
          text: ru ? "Удалить" : "Delete",
          style: "destructive",
          onPress: async () => {
            await supabase.from("meal_plans").delete().eq("id", id);
            const remainingPlans = plans.filter(p => p.id !== id);
            setPlans(remainingPlans);
            if (activeId !== id) return;
            if (remainingPlans.length > 0) {
              const next = remainingPlans[0];
              setActiveId(next.id);
              setCalories(String(next.calories));
              setGoal(next.goal);
              await supabase.from("meal_plans").update({ is_active: true }).eq("id", next.id);
            } else {
              setActiveId(null);
              startCreatingNew();
            }
          },
        },
      ],
    );
  }

  async function regenerateDay(dayIndex: number) {
    if (!activePlan) return;
    const day = activePlan.plan.plan[dayIndex];
    setRegeneratingDayIndex(dayIndex);
    try {
      const res = await callMealPlan({
        action: "regenerate_day", calories: activePlan.calories, goal: activePlan.goal, lang,
        day_total: day.day_total,
      });
      const newPlan: Plan = { plan: activePlan.plan.plan.map((d, i) => i === dayIndex ? { ...d, meals: res.meals, day_total: res.day_total } : d) };
      setPlans(prev => prev.map(p => p.id === activePlan.id ? { ...p, plan: newPlan } : p));
      updatePlanRow(activePlan.id, newPlan).catch((err) =>
        logger.warn("meal-plan", "updatePlanRow failed", { error: String(err) }));
      refreshRemaining();
    } catch (e: any) {
      handleAiError(e);
    } finally {
      setRegeneratingDayIndex(null);
    }
  }

  async function regenerateMeal(dayIndex: number, mealIndex: number) {
    if (!activePlan) return;
    const day = activePlan.plan.plan[dayIndex];
    const meal = day.meals[mealIndex];
    setRegeneratingMeal({ day: dayIndex, meal: mealIndex });
    try {
      const res = await callMealPlan({
        action: "regenerate_meal", calories: activePlan.calories, goal: activePlan.goal, lang,
        meal_type: meal.type, meal_target: meal.nutrition,
      });
      const newMeals = day.meals.map((m, i) => i === mealIndex ? { type: res.type, name: res.name, ingredients: res.ingredients, steps: res.steps, nutrition: res.nutrition } : m);
      const newPlan: Plan = { plan: activePlan.plan.plan.map((d, i) => i === dayIndex ? { ...d, meals: newMeals, day_total: sumMacros(newMeals) } : d) };
      setPlans(prev => prev.map(p => p.id === activePlan.id ? { ...p, plan: newPlan } : p));
      updatePlanRow(activePlan.id, newPlan).catch((err) =>
        logger.warn("meal-plan", "updatePlanRow failed", { error: String(err) }));
      refreshRemaining();
    } catch (e: any) {
      handleAiError(e);
    } finally {
      setRegeneratingMeal(null);
    }
  }

  const showSetupForm = creating || (initialLoadDone && plans.length === 0);

  return (
    <>
    <GeneratingOverlay visible={loading || regeneratingDayIndex !== null || regeneratingMeal !== null} />
    <ScrollView style={{ flex: 1, backgroundColor: S.bg }} contentContainerStyle={{ paddingBottom: 48 }} keyboardShouldPersistTaps="handled">
      <Stack.Screen options={{
        title:            ru ? "Меню на неделю" : "Weekly Meal Plan",
        headerShown:      true,
        headerStyle:      { backgroundColor: S.bg },
        headerTintColor:  S.text,
        headerTitleStyle: { fontWeight: "800" },
        headerRight: (!showSetupForm && activePlan)
          ? () => (
              <View style={{ flexDirection: "row", alignItems: "center" }}>
                <TouchableOpacity onPress={() => deletePlan(activePlan.id)} hitSlop={8}>
                  <Trash size={19} color={S.muted} weight="light" />
                </TouchableOpacity>
              </View>
            )
          : (showSetupForm && plans.length > 0)
          ? () => (
              <TouchableOpacity onPress={() => setCreating(false)}>
                <Text style={{ color: S.muted, fontSize: 13 }}>{ru ? "Отмена" : "Cancel"}</Text>
              </TouchableOpacity>
            )
          : undefined,
      }} />

      {!showSetupForm && plans.length > 0 && (
        <PlanTabs
          plans={plans}
          activeId={activeId}
          onSwitch={switchTo}
          onAdd={startCreatingNew}
          canAdd={plans.length < MAX_PLANS}
          S={S}
        />
      )}

      {showSetupForm ? (
        /* Setup form */
        <View style={{ padding: 20 }}>
          <View style={{ alignItems: "center", paddingTop: 24, paddingBottom: 28 }}>
            <CalendarCheck size={56} color={S.accent} weight="light" />
            <Text style={{ color: S.text, fontSize: 22, fontWeight: "800", marginTop: 12 }}>
              {ru ? "AI составит меню" : "AI Meal Planner"}
            </Text>
            <Text style={{ color: S.muted, fontSize: 14, marginTop: 6, textAlign: "center", lineHeight: 20 }}>
              {ru
                ? "Укажи калорийность и цель —\nполучи меню на 7 дней с КБЖУ"
                : "Set your calories and goal —\nget a 7-day plan with macros"}
            </Text>
          </View>

          {/* Calories */}
          <Text style={{ color: S.muted, fontSize: 11, fontWeight: "700", letterSpacing: 1, textTransform: "uppercase", marginBottom: 8 }}>
            {ru ? "Калории в день" : "Daily calories"}
          </Text>
          <View style={{ flexDirection: "row", alignItems: "center", backgroundColor: S.card, borderRadius: 16, borderWidth: 1, borderColor: S.border, paddingHorizontal: 16, paddingVertical: 6, marginBottom: 20 }}>
            <TextInput
              style={{ flex: 1, color: S.text, fontSize: 18, fontWeight: "700", fontVariant: ["tabular-nums"], paddingVertical: 8 }}
              placeholder="2000"
              placeholderTextColor={S.muted}
              keyboardType="number-pad"
              value={calories}
              onChangeText={setCalories}
            />
            <Text style={{ color: S.muted, fontSize: 14 }}>{ru ? "ккал" : "kcal"}</Text>
          </View>

          {/* Goal */}
          <Text style={{ color: S.muted, fontSize: 11, fontWeight: "700", letterSpacing: 1, textTransform: "uppercase", marginBottom: 8 }}>
            {ru ? "Цель" : "Goal"}
          </Text>
          <View style={{ gap: 8, marginBottom: 28 }}>
            {GOAL_OPTIONS.map(g => (
              <TouchableOpacity
                key={g.key}
                onPress={() => setGoal(g.key)}
                style={{
                  backgroundColor: goal === g.key ? S.accent + "22" : S.card,
                  borderRadius: 16, borderWidth: 1,
                  borderColor: goal === g.key ? S.accent : S.border,
                  padding: 16, flexDirection: "row", alignItems: "center",
                }}
              >
                <View style={{
                  width: 20, height: 20, borderRadius: 8, borderWidth: 2,
                  borderColor: goal === g.key ? S.accent : S.border,
                  backgroundColor: goal === g.key ? S.accent : "transparent",
                  marginRight: 12,
                }} />
                <Text style={{ color: goal === g.key ? S.accent : S.text, fontWeight: "600", fontSize: 15 }}>
                  {ru ? g.ru : g.en}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <TouchableOpacity
            onPress={generate}
            disabled={loading}
            style={{
              backgroundColor: loading ? S.card2 : "#C7A86C",
              borderRadius: 20, paddingVertical: 17,
              alignItems: "center", flexDirection: "row", justifyContent: "center", gap: 10,
              borderWidth: loading ? 1 : 0, borderColor: S.border,
            }}
          >
            {loading
              ? <>
                  <ActivityIndicator size="small" color={S.muted} />
                  <Text style={{ color: S.muted, fontSize: 15, fontWeight: "700" }}>
                    {ru ? "Генерирую..." : "Generating..."}
                  </Text>
                </>
              : <>
                  <Sparkle size={18} color="#0D3A35" weight="fill" />
                  <Text style={{ color: "#0D3A35", fontSize: 16, fontWeight: "800" }}>
                    {ru ? "Составить меню" : "Generate Plan"}
                  </Text>
                </>
            }
          </TouchableOpacity>

          <Text style={{ color: S.muted, fontSize: 12, textAlign: "center", marginTop: 10 }}>
            {ru ? `Осталось генераций сегодня: ${remaining} из ${DAILY_LIMIT}` : `Generations left today: ${remaining} of ${DAILY_LIMIT}`}
          </Text>
        </View>
      ) : activePlan ? (
        /* Plan results */
        <View style={{ padding: 16 }}>
          {/* Summary */}
          {activePlan.plan.plan.length > 0 && (
            <View style={{ backgroundColor: S.card, borderRadius: 20, borderWidth: 1, borderColor: S.border, padding: 16, marginBottom: 16 }}>
              <Text style={{ color: S.text, fontWeight: "700", fontSize: 15, marginBottom: 10 }}>
                {ru ? "Среднее КБЖУ в день" : "Average daily macros"}
              </Text>
              <MacroRow
                n={{
                  calories: Math.round(activePlan.plan.plan.reduce((s, d) => s + d.day_total.calories, 0) / activePlan.plan.plan.length),
                  protein:  Math.round(activePlan.plan.plan.reduce((s, d) => s + d.day_total.protein, 0)  / activePlan.plan.plan.length),
                  fat:      Math.round(activePlan.plan.plan.reduce((s, d) => s + d.day_total.fat, 0)      / activePlan.plan.plan.length),
                  carbs:    Math.round(activePlan.plan.plan.reduce((s, d) => s + d.day_total.carbs, 0)    / activePlan.plan.plan.length),
                }}
                S={S}
                ru={ru}
              />
            </View>
          )}

          {/* Day cards */}
          {activePlan.plan.plan.map((day, dayIndex) => (
            <DayCard
              key={day.day}
              day={day}
              S={S}
              ru={ru}
              onRegenerateDay={() => regenerateDay(dayIndex)}
              onRegenerateMeal={(mealIndex) => regenerateMeal(dayIndex, mealIndex)}
              regeneratingDay={regeneratingDayIndex === dayIndex}
              regeneratingMealIndex={regeneratingMeal?.day === dayIndex ? regeneratingMeal.meal : null}
            />
          ))}

          <Text style={{ color: S.muted, fontSize: 12, textAlign: "center", marginTop: 6 }}>
            {ru ? `Осталось генераций сегодня: ${remaining} из ${DAILY_LIMIT}` : `Generations left today: ${remaining} of ${DAILY_LIMIT}`}
          </Text>
        </View>
      ) : null}
    </ScrollView>
    </>
  );
}
