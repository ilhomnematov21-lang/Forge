import { useState } from "react";
import {
  View, Text, TextInput, TouchableOpacity,
  SafeAreaView, StatusBar, KeyboardAvoidingView, Platform, ScrollView,
} from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { useSettings } from "../../lib/settings-context";
import { StepDots } from "./_shared";

type Gender = "male" | "female" | "other";

const GENDERS: { value: Gender; label: string }[] = [
  { value: "male",   label: "Муж" },
  { value: "female", label: "Жен" },
];

export default function BodyScreen() {
  const { colors: S } = useSettings();
  const params = useLocalSearchParams<{ goal: string; name?: string }>();

  const [gender,    setGender]    = useState<Gender | null>(null);
  const [ageStr,    setAgeStr]    = useState("");
  const [heightStr, setHeightStr] = useState("");
  const [weightStr, setWeightStr] = useState("");

  const age    = parseInt(ageStr, 10);
  const height = parseInt(heightStr, 10);
  const weight = parseFloat(weightStr);

  const ageTooYoung = ageStr.length > 0 && Number.isFinite(age) && age < 16;

  const valid =
    gender !== null &&
    Number.isFinite(age)    && age    >= 16 && age    <= 100 &&
    Number.isFinite(height) && height >= 100 && height <= 250 &&
    Number.isFinite(weight) && weight >= 30  && weight <= 300;

  function next() {
    if (!valid || !gender) return;
    router.push({
      pathname: "/onboarding/activity",
      params: {
        goal:   params.goal ?? "maintain",
        name:   params.name ?? "",
        gender,
        age:    String(age),
        height: String(height),
        weight: String(weight),
      },
    });
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: S.bg }}>
      <StatusBar barStyle="light-content" />
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        <ScrollView
          contentContainerStyle={{ flexGrow: 1 }}
          keyboardShouldPersistTaps="handled"
        >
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
                <StepDots step={2} />
              </View>
              <View style={{ width: 38 }} />
            </View>

            <View style={{ marginBottom: 32 }}>
              <Text style={{ color: S.text, fontSize: 28, fontWeight: "800", letterSpacing: -0.5, lineHeight: 34 }}>
                Твои параметры
              </Text>
              <Text style={{ color: S.textSub, fontSize: 15, marginTop: 8 }}>
                Нужны для точного расчёта КБЖУ
              </Text>
            </View>

            {/* Gender */}
            <Text style={{ color: S.textSub, fontSize: 13, fontWeight: "600", marginBottom: 10, letterSpacing: 0.5 }}>
              ПОЛ
            </Text>
            <View style={{ flexDirection: "row", gap: 10, marginBottom: 28 }}>
              {GENDERS.map((g) => {
                const active = gender === g.value;
                return (
                  <TouchableOpacity
                    key={g.value}
                    onPress={() => setGender(g.value)}
                    activeOpacity={0.75}
                    style={{
                      flex: 1, paddingVertical: 14,
                      alignItems: "center", borderRadius: 14,
                      backgroundColor: active ? S.accent + "18" : S.card,
                      borderWidth: 1.5,
                      borderColor: active ? S.accent : S.border,
                    }}
                  >
                    <Text style={{ color: active ? S.accent : S.text, fontWeight: "700", fontSize: 15 }}>
                      {g.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* Numeric fields */}
            {([
              { label: "ВОЗРАСТ",  value: ageStr,    setter: setAgeStr,    placeholder: "25", unit: "лет",  keyboard: "number-pad" as const },
              { label: "РОСТ",     value: heightStr,  setter: setHeightStr, placeholder: "175", unit: "см",  keyboard: "number-pad" as const },
              { label: "ВЕС",      value: weightStr,  setter: setWeightStr, placeholder: "70",  unit: "кг",  keyboard: "decimal-pad" as const },
            ]).map((f) => {
              const isAge = f.label === "ВОЗРАСТ";
              const borderColor = isAge && ageTooYoung ? S.red : S.border;
              return (
                <View key={f.label} style={{ marginBottom: 20 }}>
                  <Text style={{ color: S.textSub, fontSize: 13, fontWeight: "600", marginBottom: 8, letterSpacing: 0.5 }}>
                    {f.label}
                  </Text>
                  <View style={{
                    flexDirection: "row", alignItems: "center",
                    backgroundColor: S.card, borderWidth: 1, borderColor,
                    borderRadius: 14, paddingHorizontal: 16,
                  }}>
                    <TextInput
                      style={{ flex: 1, color: S.text, fontSize: 18, fontWeight: f.value ? "600" : "300", paddingVertical: 14 }}
                      placeholder={f.placeholder}
                      placeholderTextColor={S.muted}
                      keyboardType={f.keyboard}
                      value={f.value}
                      onChangeText={f.setter}
                      maxLength={5}
                    />
                    <Text style={{ color: S.textSub, fontSize: 15, fontWeight: "500" }}>{f.unit}</Text>
                  </View>
                  {isAge && ageTooYoung && (
                    <Text style={{ color: S.red, fontSize: 12, marginTop: 6 }}>
                      Приложение доступно только с 16 лет
                    </Text>
                  )}
                </View>
              );
            })}

            <TouchableOpacity
              onPress={next}
              disabled={!valid}
              activeOpacity={0.85}
              style={{
                backgroundColor: valid ? "#C7A86C" : S.card2,
                borderRadius: 16,
                paddingVertical: 16,
                alignItems: "center",
                marginTop: 12,
              }}
            >
              <Text style={{ color: valid ? "#0D3A35" : S.muted, fontWeight: "700", fontSize: 16 }}>
                Далее
              </Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
