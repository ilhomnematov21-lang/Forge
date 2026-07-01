import { useState } from "react";
import { View, Text, TouchableOpacity, SafeAreaView, StatusBar, ScrollView } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { useSettings } from "../../lib/settings-context";
import { StepDots } from "./_shared";
import type { ActivityLevel } from "../../types/database";

const OPTIONS: {
  value: ActivityLevel;
  ru: string; subRu: string;
  en: string; subEn: string;
}[] = [
  {
    value:  "sedentary",
    ru:     "Мало движения",
    subRu:  "Сидячая работа, без тренировок",
    en:     "Sedentary",
    subEn:  "Desk job, no workouts",
  },
  {
    value:  "lightly_active",
    ru:     "1–3 раза в неделю",
    subRu:  "Лёгкие тренировки или прогулки",
    en:     "1–3 times a week",
    subEn:  "Light workouts or walks",
  },
  {
    value:  "moderately_active",
    ru:     "3–5 раз в неделю",
    subRu:  "Умеренная активность",
    en:     "3–5 times a week",
    subEn:  "Moderate activity",
  },
  {
    value:  "very_active",
    ru:     "6–7 раз в неделю",
    subRu:  "Интенсивные тренировки",
    en:     "6–7 times a week",
    subEn:  "Intense training",
  },
  {
    value:  "extra_active",
    ru:     "Физическая работа + тренировки",
    subRu:  "Очень высокая нагрузка",
    en:     "Physical job + workouts",
    subEn:  "Very high activity load",
  },
];

export default function ActivityScreen() {
  const { colors: S, lang } = useSettings();
  const params = useLocalSearchParams<{
    goal: string; name?: string; gender: string; age: string; height: string; weight: string;
  }>();
  const [selected, setSelected] = useState<ActivityLevel>("lightly_active");
  const ru = lang === "ru";

  function navigate(activity: ActivityLevel) {
    router.push({
      pathname: "/onboarding/result",
      params: { ...params, name: params.name ?? "", activity },
    });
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
            <StepDots step={3} />
          </View>
          <TouchableOpacity
            onPress={() => navigate("sedentary")}
            hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
          >
            <Text style={{ color: S.textSub, fontSize: 14 }}>{ru ? "Пропустить" : "Skip"}</Text>
          </TouchableOpacity>
        </View>

        <View style={{ marginBottom: 28 }}>
          <Text style={{ color: S.text, fontSize: 28, fontWeight: "800", letterSpacing: -0.5, lineHeight: 34 }}>
            {ru ? "Уровень активности" : "Activity Level"}
          </Text>
          <Text style={{ color: S.textSub, fontSize: 15, marginTop: 8 }}>
            {ru ? "Влияет на суточный расход энергии" : "Affects daily energy expenditure"}
          </Text>
        </View>

        <ScrollView style={{ flex: 1 }} showsVerticalScrollIndicator={false}>
          <View style={{ gap: 10 }}>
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
                    padding: 18,
                    flexDirection: "row",
                    alignItems: "center",
                    gap: 12,
                  }}
                >
                  <View style={{
                    width: 20, height: 20, borderRadius: 8,
                    borderWidth: 2, borderColor: active ? S.accent : S.border,
                    backgroundColor: active ? S.accent : "transparent",
                    alignItems: "center", justifyContent: "center",
                    flexShrink: 0,
                  }}>
                    {active && <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: "#14161A" }} />}
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={{ color: active ? S.accent : S.text, fontWeight: "700", fontSize: 15 }}>
                      {ru ? opt.ru : opt.en}
                    </Text>
                    <Text style={{ color: S.textSub, fontSize: 13, marginTop: 2 }}>
                      {ru ? opt.subRu : opt.subEn}
                    </Text>
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>
        </ScrollView>

        <TouchableOpacity
          onPress={() => navigate(selected)}
          activeOpacity={0.85}
          style={{
            backgroundColor: "#C7A86C",
            borderRadius: 16,
            paddingVertical: 16,
            alignItems: "center",
            marginTop: 20,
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
