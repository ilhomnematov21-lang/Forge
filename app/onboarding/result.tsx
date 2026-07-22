import { useState, useEffect } from "react";
import {
  View, Text, TouchableOpacity, SafeAreaView,
  StatusBar, ActivityIndicator,
} from "react-native";
import { Alert } from "../../components/ForgeAlert";
import { router, useLocalSearchParams } from "expo-router";
import { useSettings } from "../../lib/settings-context";
import { supabase } from "../../lib/supabase";
import { track } from "../../lib/track";
import { logger } from "../../lib/logger";
import { StepDots } from "./_shared";
import type { Goal, ActivityLevel, Profile } from "../../types/database";

const ACTIVITY_MULTIPLIERS: Record<ActivityLevel, number> = {
  sedentary:         1.2,
  lightly_active:    1.375,
  moderately_active: 1.55,
  very_active:       1.725,
  extra_active:      1.9,
};

const ACTIVITY_LABELS_RU: Record<ActivityLevel, string> = {
  sedentary:         "Мало движения",
  lightly_active:    "1–3 раза в неделю",
  moderately_active: "3–5 раз в неделю",
  very_active:       "6–7 раз в неделю",
  extra_active:      "Физ. работа + тренировки",
};

const ACTIVITY_LABELS_EN: Record<ActivityLevel, string> = {
  sedentary:         "Sedentary",
  lightly_active:    "1–3 times/week",
  moderately_active: "3–5 times/week",
  very_active:       "6–7 times/week",
  extra_active:      "Physical job + workouts",
};

const GOAL_LABELS_RU: Record<Goal, string> = {
  lose_weight:  "Снизить вес",
  maintain:     "Поддержать форму",
  gain_muscle:  "Набрать мышечную массу",
};

const GOAL_LABELS_EN: Record<Goal, string> = {
  lose_weight:  "Lose Weight",
  maintain:     "Stay Fit",
  gain_muscle:  "Build Muscle",
};

function calcBMR(weight: number, height: number, age: number, gender: string): number {
  const base = 10 * weight + 6.25 * height - 5 * age;
  if (gender === "male")   return base + 5;
  if (gender === "female") return base - 161;
  return base - 78;
}

function calcPlan(
  weight: number, height: number, age: number,
  gender: string, activity: ActivityLevel, goal: Goal,
) {
  const bmr  = calcBMR(weight, height, age, gender);
  const tdee = Math.round(bmr * ACTIVITY_MULTIPLIERS[activity]);

  let calories: number;
  if (goal === "lose_weight")       calories = Math.round(tdee * 0.80);
  else if (goal === "gain_muscle")  calories = Math.round(tdee * 1.10);
  else                              calories = tdee;

  const proteinPerKg = goal === "gain_muscle" ? 2.2 : goal === "lose_weight" ? 2.0 : 1.8;
  const protein = Math.round(weight * proteinPerKg);
  const fatCals = Math.round(calories * (goal === "gain_muscle" ? 0.25 : 0.30));
  const fat     = Math.round(fatCals / 9);
  const carbs   = Math.max(Math.round((calories - protein * 4 - fat * 9) / 4), 50);

  return { calories, protein, fat, carbs };
}

export default function ResultScreen() {
  const { colors: S, lang } = useSettings();
  const [saving,     setSaving]     = useState(false);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const ru = lang === "ru";

  useEffect(() => {
    supabase.auth.getUser().then(({ data: { user } }) => setIsLoggedIn(!!user));
  }, []);

  const params = useLocalSearchParams<{
    goal: string; name?: string; gender: string; age: string; height: string;
    weight: string; activity: string;
  }>();

  const goal     = (params.goal     ?? "maintain")       as Goal;
  const name     =  params.name?.trim() || null;
  const gender   =  params.gender   ?? "other";
  const activity = (params.activity ?? "lightly_active") as ActivityLevel;
  const age      = parseInt(params.age    ?? "25", 10);
  const height   = parseInt(params.height ?? "170", 10);
  const weight   = parseFloat(params.weight ?? "70");

  const plan = calcPlan(weight, height, age, gender, activity, goal);

  const MACROS = [
    { labelRu: "Белки",    labelEn: "Protein", value: plan.protein, unit: ru ? "г" : "g", color: S.protein },
    { labelRu: "Углеводы", labelEn: "Carbs",   value: plan.carbs,   unit: ru ? "г" : "g", color: S.carbs   },
    { labelRu: "Жиры",     labelEn: "Fat",     value: plan.fat,     unit: ru ? "г" : "g", color: S.fat     },
  ];

  async function handleContinue() {
    if (isLoggedIn) {
      setSaving(true);
      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) throw new Error("no user");

        const updateData: Partial<Omit<Profile, "id" | "created_at">> = {
          goal,
          gender:               gender as "male" | "female" | "other",
          age,
          height_cm:            height,
          weight_kg:            weight,
          activity_level:       activity,
          daily_calories_goal:  plan.calories,
          daily_protein_goal:   plan.protein,
          daily_carbs_goal:     plan.carbs,
          daily_fat_goal:       plan.fat,
          onboarding_completed: true,
        };
        if (name) updateData.name = name;
        const { error } = await supabase.from("profiles").update(updateData).eq("id", user.id);
        if (error) throw error;
        track("onboarding_done");
        router.replace("/(tabs)");
      } catch (err) {
        logger.error("onboarding/result", "profile save failed", err);
        Alert.alert(
          ru ? "Ошибка" : "Error",
          ru ? "Не удалось сохранить данные. Проверь соединение." : "Failed to save data. Check your connection.",
        );
        setSaving(false);
      }
    } else {
      track("onboarding_done");
      router.push({
        pathname: "/(auth)/register",
        params: {
          prefilledName: name || undefined,
          goal,
          gender,
          age:      String(age),
          height:   String(height),
          weight:   String(weight),
          activity,
          calories: String(plan.calories),
          protein:  String(plan.protein),
          fat:      String(plan.fat),
          carbs:    String(plan.carbs),
        },
      });
    }
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: S.bg }}>
      <StatusBar barStyle="light-content" />
      <View style={{ flex: 1, paddingHorizontal: 24, paddingTop: 28, paddingBottom: 32 }}>

        {/* Header row */}
        <View style={{ flexDirection: "row", alignItems: "center", marginBottom: 28 }}>
          <TouchableOpacity
            onPress={() => router.back()}
            hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
            style={{ marginRight: 16 }}
          >
            <Text style={{ color: S.text, fontSize: 22 }}>←</Text>
          </TouchableOpacity>
          <View style={{ flex: 1 }}>
            <StepDots step={4} />
          </View>
          <View style={{ width: 38 }} />
        </View>

        <Text style={{ color: S.text, fontSize: 28, fontWeight: "800", letterSpacing: -0.5, marginBottom: 6 }}>
          {name
            ? (ru ? `${name}, твой план! 🎯` : `${name}, your plan! 🎯`)
            : (ru ? "Твой план 🎯" : "Your plan 🎯")
          }
        </Text>

        {/* Tags row */}
        <View style={{ flexDirection: "row", gap: 8, marginBottom: 28, flexWrap: "wrap" }}>
          <View style={{ backgroundColor: S.card2, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 5 }}>
            <Text style={{ color: S.textSub, fontSize: 13 }}>
              {ru ? GOAL_LABELS_RU[goal] : GOAL_LABELS_EN[goal]}
            </Text>
          </View>
          <View style={{ backgroundColor: S.card2, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 5 }}>
            <Text style={{ color: S.textSub, fontSize: 13 }}>
              {ru ? ACTIVITY_LABELS_RU[activity] : ACTIVITY_LABELS_EN[activity]}
            </Text>
          </View>
        </View>

        {/* Calorie card */}
        <View style={{
          backgroundColor: S.card, borderRadius: 20, padding: 28,
          alignItems: "center", marginBottom: 16,
          borderWidth: 1, borderColor: S.border,
        }}>
          <Text style={{
            color: S.accent, fontSize: 56, fontWeight: "900",
            letterSpacing: -2, fontVariant: ["tabular-nums"],
          }}>
            {plan.calories.toLocaleString(ru ? "ru" : "en")}
          </Text>
          <Text style={{ color: S.textSub, fontSize: 16, marginTop: 4 }}>
            {ru ? "ккал / день" : "kcal / day"}
          </Text>
        </View>

        {/* Macros */}
        <View style={{ flexDirection: "row", gap: 10, marginBottom: 24 }}>
          {MACROS.map((m) => (
            <View
              key={m.labelRu}
              style={{
                flex: 1, backgroundColor: S.card, borderRadius: 16, padding: 16,
                alignItems: "center", borderWidth: 1, borderColor: S.border,
              }}
            >
              <Text style={{
                color: m.color, fontSize: 24, fontWeight: "800",
                fontVariant: ["tabular-nums"],
              }}>
                {m.value}
              </Text>
              <Text style={{ color: S.textSub, fontSize: 12, marginTop: 2 }}>{m.unit}</Text>
              <Text style={{ color: S.text, fontSize: 12, fontWeight: "600", marginTop: 4 }}>
                {ru ? m.labelRu : m.labelEn}
              </Text>
            </View>
          ))}
        </View>

        {/* Disclaimer */}
        <Text style={{ color: S.textSub, fontSize: 12, lineHeight: 18, flex: 1 }}>
          {ru
            ? <>Это отправная точка на основе расчётных формул. Наблюдай за результатами и корректируй по самочувствию.{" "}<Text style={{ color: S.muted }}>Не является медицинским советом.</Text></>
            : <>This is a starting point based on standard formulas. Track your results and adjust based on how you feel.{" "}<Text style={{ color: S.muted }}>Not medical advice.</Text></>
          }
        </Text>

        <TouchableOpacity
          onPress={handleContinue}
          disabled={saving}
          activeOpacity={0.85}
          style={{
            backgroundColor: "#C7A86C",
            borderRadius: 16,
            paddingVertical: 16,
            alignItems: "center",
            marginTop: 16,
          }}
        >
          {saving
            ? <ActivityIndicator color="#0D3A35" />
            : <Text style={{ color: "#0D3A35", fontWeight: "800", fontSize: 17 }}>
                {isLoggedIn
                  ? (ru ? "Сохранить план" : "Save Plan")
                  : (ru ? "Создать аккаунт и начать" : "Create Account & Start")
                }
              </Text>
          }
        </TouchableOpacity>

        {!isLoggedIn && (
          <TouchableOpacity
            onPress={() => router.push("/(auth)/login")}
            activeOpacity={0.7}
            style={{ alignItems: "center", paddingVertical: 14 }}
          >
            <Text style={{ color: S.muted, fontSize: 14 }}>
              {ru ? "Уже есть аккаунт?" : "Already have an account?"}{" "}
              <Text style={{ color: S.accent, fontWeight: "600" }}>{ru ? "Войти" : "Sign In"}</Text>
            </Text>
          </TouchableOpacity>
        )}
      </View>
    </SafeAreaView>
  );
}
