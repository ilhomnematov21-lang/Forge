import { useState } from "react";
import { View, Text, TouchableOpacity, SafeAreaView, StatusBar } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { useSettings } from "../../lib/settings-context";
import { StepDots } from "./_shared";
import type { Goal } from "../../types/database";

const OPTIONS: { value: Goal; label: string; sub: string }[] = [
  { value: "lose_weight",  label: "Снизить вес",            sub: "Дефицит калорий, сохранение мышц" },
  { value: "maintain",     label: "Поддержать форму",        sub: "Поддерживающий уровень калорий" },
  { value: "gain_muscle",  label: "Набрать мышечную массу",  sub: "Профицит калорий, рост силы" },
];

export default function GoalScreen() {
  const { colors: S } = useSettings();
  const params = useLocalSearchParams<{ name?: string }>();
  const [selected, setSelected] = useState<Goal>("maintain");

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
            Какая у тебя цель?
          </Text>
          <Text style={{ color: S.textSub, fontSize: 15, marginTop: 8 }}>
            Влияет на расчёт калорий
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
                    width: 20, height: 20, borderRadius: 10,
                    borderWidth: 2, borderColor: active ? S.accent : S.border,
                    backgroundColor: active ? S.accent : "transparent",
                    alignItems: "center", justifyContent: "center",
                  }}>
                    {active && <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: "#14161A" }} />}
                  </View>
                  <Text style={{ color: active ? S.accent : S.text, fontWeight: "700", fontSize: 16, flex: 1 }}>
                    {opt.label}
                  </Text>
                </View>
                <Text style={{ color: S.textSub, fontSize: 13, marginTop: 6, marginLeft: 30 }}>
                  {opt.sub}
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
          <Text style={{ color: "#0D3A35", fontWeight: "800", fontSize: 17 }}>Далее</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}
