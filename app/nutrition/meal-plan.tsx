import { useState, useCallback } from "react";
import {
  View, Text, ScrollView, TouchableOpacity,
  TextInput, ActivityIndicator, Alert,
} from "react-native";
import { Stack, useFocusEffect } from "expo-router";
import { Sunrise, Sun, Moon, Apple, CalendarCheck, Sparkle, ForkKnife } from "phosphor-react-native";
import { useSettings } from "../../lib/settings-context";
import { supabase } from "../../lib/supabase";

interface Meal {
  type:        string;
  name:        string;
  ingredients: string[];
  nutrition:   { calories: number; protein: number; fat: number; carbs: number };
}
interface DayPlan {
  day:       number;
  day_name:  string;
  meals:     Meal[];
  day_total: { calories: number; protein: number; fat: number; carbs: number };
}
interface Plan {
  plan: DayPlan[];
}

type PhosphorIcon = React.ComponentType<{ size?: number; color?: string; weight?: string }>;

const MEAL_ICONS: Record<string, PhosphorIcon> = {
  breakfast: Sunrise,
  lunch:     Sun,
  dinner:    Moon,
  snack:     Apple,
};

const GOAL_OPTIONS = [
  { key: "lose_weight", ru: "Похудение",   en: "Weight Loss"  },
  { key: "gain_muscle", ru: "Набор мышц",  en: "Muscle Gain"  },
  { key: "maintain",    ru: "Поддержание", en: "Stay Fit"     },
] as const;

function MacroRow({ n, S, ru }: { n: { calories: number; protein: number; fat: number; carbs: number }; S: any; ru: boolean }) {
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

function DayCard({ day, S, ru }: { day: DayPlan; S: any; ru: boolean }) {
  const [open, setOpen] = useState(false);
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
        <Text style={{ color: S.muted, fontSize: 18 }}>{open ? "▲" : "▼"}</Text>
      </TouchableOpacity>

      {open && (
        <View style={{ borderTopWidth: 1, borderColor: S.border, padding: 14, gap: 12 }}>
          {day.meals.map((meal, i) => (
            <View key={i} style={{ gap: 4 }}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                {(() => { const MealIcon = MEAL_ICONS[meal.type] ?? ForkKnife; return <MealIcon size={18} color={S.accent} weight="light" />; })()}
                <Text style={{ color: S.text, fontWeight: "700", fontSize: 15 }}>{meal.name}</Text>
              </View>
              {meal.ingredients?.length > 0 && (
                <Text style={{ color: S.muted, fontSize: 12, marginLeft: 26 }}>
                  {meal.ingredients.join("  ·  ")}
                </Text>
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
          ))}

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

export default function MealPlanScreen() {
  const { colors: S, lang } = useSettings();
  const ru = lang === "ru";

  const [calories, setCalories] = useState("");
  const [goal,     setGoal]     = useState<"lose_weight" | "gain_muscle" | "maintain">("maintain");
  const [loading,  setLoading]  = useState(false);
  const [plan,     setPlan]     = useState<Plan | null>(null);

  // Pre-fill calories from profile
  useFocusEffect(useCallback(() => {
    if (calories) return;
    (async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      const { data } = await (supabase as any).from("profiles").select("daily_calories_goal,goal").eq("id", user.id).single();
      if (data?.daily_calories_goal) setCalories(String(data.daily_calories_goal));
      if (data?.goal && ["lose_weight","gain_muscle","maintain"].includes(data.goal)) setGoal(data.goal);
    })();
  }, []));

  async function generate() {
    const kcal = parseInt(calories, 10);
    if (!kcal || kcal < 500 || kcal > 10000) {
      Alert.alert(ru ? "Ошибка" : "Error", ru ? "Введи корректные калории (500–10000)" : "Enter valid calories (500–10000)");
      return;
    }

    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke("ai-meal-plan", {
        body: { calories: kcal, goal, lang },
      });
      if (error) throw new Error(error.message);
      if (data?.error) {
        if (data.error === "Daily limit reached") {
          Alert.alert(
            ru ? "Лимит исчерпан" : "Daily limit",
            ru ? `Сегодня доступно ${data.limit} генераций. Приходи завтра!` : `You've used ${data.limit} plans today. Come back tomorrow!`,
          );
          return;
        }
        throw new Error(data.error);
      }
      setPlan(data as Plan);
    } catch (e: any) {
      Alert.alert(ru ? "Ошибка" : "Error", e.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <ScrollView style={{ flex: 1, backgroundColor: S.bg }} contentContainerStyle={{ paddingBottom: 48 }} keyboardShouldPersistTaps="handled">
      <Stack.Screen options={{
        title:            ru ? "Меню на неделю" : "Weekly Meal Plan",
        headerShown:      true,
        headerStyle:      { backgroundColor: S.bg },
        headerTintColor:  S.text,
        headerTitleStyle: { fontWeight: "800" },
        headerRight: plan
          ? () => (
              <TouchableOpacity onPress={() => setPlan(null)} style={{ marginRight: 16 }}>
                <Text style={{ color: S.muted, fontSize: 13 }}>{ru ? "Заново" : "Reset"}</Text>
              </TouchableOpacity>
            )
          : undefined,
      }} />

      {!plan ? (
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
            {ru ? "~5 генераций в день" : "~5 generations per day"}
          </Text>
        </View>
      ) : (
        /* Plan results */
        <View style={{ padding: 16 }}>
          {/* Summary */}
          {plan.plan.length > 0 && (
            <View style={{ backgroundColor: S.card, borderRadius: 20, borderWidth: 1, borderColor: S.border, padding: 16, marginBottom: 16 }}>
              <Text style={{ color: S.text, fontWeight: "700", fontSize: 15, marginBottom: 10 }}>
                {ru ? "Среднее КБЖУ в день" : "Average daily macros"}
              </Text>
              <MacroRow
                n={{
                  calories: Math.round(plan.plan.reduce((s, d) => s + d.day_total.calories, 0) / plan.plan.length),
                  protein:  Math.round(plan.plan.reduce((s, d) => s + d.day_total.protein, 0)  / plan.plan.length),
                  fat:      Math.round(plan.plan.reduce((s, d) => s + d.day_total.fat, 0)      / plan.plan.length),
                  carbs:    Math.round(plan.plan.reduce((s, d) => s + d.day_total.carbs, 0)    / plan.plan.length),
                }}
                S={S}
                ru={ru}
              />
            </View>
          )}

          {/* Day cards */}
          {plan.plan.map(day => (
            <DayCard key={day.day} day={day} S={S} ru={ru} />
          ))}
        </View>
      )}
    </ScrollView>
  );
}
