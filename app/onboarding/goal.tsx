import { useState } from "react";
import { View, Text, TouchableOpacity, SafeAreaView, StatusBar } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { useSettings } from "../../lib/settings-context";
import { StepDots } from "./_shared";
import type { Goal } from "../../types/database";

const OPTIONS: { value: Goal; ru: string; subRu: string; en: string; subEn: string }[] = [
  {
    value:  "lose_weight",
    ru:     "Снизить вес",
    subRu:  "Дефицит калорий, сохранение мышц",
    en:     "Lose Weight",
    subEn:  "Calorie deficit, preserve muscle",
  },
  {
    value:  "maintain",
    ru:     "Поддержать форму",
    subRu:  "Поддерживающий уровень калорий",
    en:     "Stay Fit",
    subEn:  "Maintenance calorie level",
  },
  {
    value:  "gain_muscle",
    ru:     "Набрать мышечную массу",
    subRu:  "Профицит калорий, рост силы",
    en:     "Build Muscle",
    subEn:  "Calorie surplus, strength gain",
  },
];

export default function GoalScreen() {
  const { colors: S, lang } = useSettings();
  const params = useLocalSearchParams<{ name?: string }>();
  const [selected, setSelected] = useState<Goal>("maintain");
  const ru = lang === "ru";

  function next() {
    router.push({ pathname: "/onboarding/body", params: { goal: selected, name: params.name ?? "" } });
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: S.bg }}>
      <StatusBar barStyle="light-content" />
      <View style={{ flex: 1, paddingHorizontal: 24, paddingTop: 28, paddingBottom: 32 }}>

        <StepDots step={1} />

        <View style={{ marginTop: 36, marginBottom: 36 }}>
          <Text style={{ color: S.text, fontSize: 28, fontWeight: "800", letterSpacing: -0.5, lineHeight: 34 }}>
            {ru ? "Какая у тебя цель?" : "What's your goal?"}
          </Text>
          <Text style={{ color: S.textSub, fontSize: 15, marginTop: 8 }}>
            {ru ? "Влияет на расчёт калорий" : "Affects calorie calculation"}
          </Text>
        </View>

        <View style={{ gap: 12, flex: 1 }}>
          {OPTIONS.map((opt) => {
            const active = selected === opt.value;
            return (
              <TouchableOpacity
                key={opt.value}
                onPress={() => setSelected(opt.value)}
                activeOpacity={0.75}
                style={{
                  backgroundColor: active ? S.accent + "18" : S.card,
                  borderWidth: 1.5,
                  borderColor: active ? S.accent : S.border,
                  borderRadius: 16,
                  padding: 20,
                }}
              >
                <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
                  <View style={{
                    width: 20, height: 20, borderRadius: 8,
                    borderWidth: 2, borderColor: active ? S.accent : S.border,
                    backgroundColor: active ? S.accent : "transparent",
                    alignItems: "center", justifyContent: "center",
                  }}>
                    {active && <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: "#14161A" }} />}
                  </View>
                  <Text style={{ color: active ? S.accent : S.text, fontWeight: "700", fontSize: 16, flex: 1 }}>
                    {ru ? opt.ru : opt.en}
                  </Text>
                </View>
                <Text style={{ color: S.textSub, fontSize: 13, marginTop: 6, marginLeft: 30 }}>
                  {ru ? opt.subRu : opt.subEn}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <TouchableOpacity
          onPress={next}
          activeOpacity={0.85}
          style={{
            backgroundColor: "#C7A86C",
            borderRadius: 16,
            paddingVertical: 16,
            alignItems: "center",
            marginTop: 24,
          }}
        >
          <Text style={{ color: "#0D3A35", fontWeight: "800", fontSize: 17 }}>
            {ru ? "Далее" : "Next"}
          </Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}
