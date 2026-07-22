import { useState, useEffect } from "react";
import {
  View, Text, TouchableOpacity, SafeAreaView, StatusBar,
  TextInput, KeyboardAvoidingView, Platform, ScrollView,
} from "react-native";
import { router } from "expo-router";
import { Barbell, Sparkle, ForkKnife } from "phosphor-react-native";
import { supabase } from "../../lib/supabase";
import { useSettings } from "../../lib/settings-context";

const T = {
  login:     { ru: "Войти",                     en: "Sign In" },
  subtitle:  { ru: "Твой персональный тренер\nи нутрициолог", en: "Your personal trainer\nand nutritionist" },
  features:  {
    ru: [
      "Персональный расчёт КБЖУ и макросов",
      "Программы тренировок с прогрессией",
      "AI-шеф — рецепты из твоих продуктов",
    ],
    en: [
      "Personal calorie & macro calculation",
      "Progressive training programs",
      "AI chef — recipes from your ingredients",
    ],
  },
  nameTitle:   { ru: "Как тебя зовут?",           en: "What's your name?" },
  nameSub:     { ru: "Чтобы обращаться лично",    en: "So we can address you personally" },
  placeholder: { ru: "Введи своё имя...",          en: "Enter your name..." },
  btnName:     { ru: (n: string) => `Поехали, ${n}! →`, en: (n: string) => `Let's go, ${n}! →` },
  btnStart:    { ru: "Начать →",                  en: "Get started →" },
  disclaimer:  {
    ru: "Займёт ~2 минуты. Данные используются\nтолько для персонализации плана.",
    en: "Takes ~2 minutes. Data is used\nonly for plan personalization.",
  },
};

export default function WelcomeScreen() {
  const { colors: S, lang, setLang } = useSettings();
  const [name, setName] = useState("");

  useEffect(() => {
    supabase.auth.getUser().then(({ data: { user } }) => {
      const metaName = user?.user_metadata?.name as string | undefined;
      if (metaName) setName(metaName);
    });
  }, []);

  const trimmed = name.trim();
  const ru = lang === "ru";

  function proceed() {
    router.push({ pathname: "/onboarding/goal", params: { name: trimmed } });
  }

  const icons = [
    <Sparkle   key="sparkle"   size={22} color={S.accent} weight="fill"  />,
    <Barbell   key="barbell"   size={22} color={S.accent} weight="light" />,
    <ForkKnife key="forkknife" size={22} color={S.accent} weight="light" />,
  ];

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: S.bg }}>
      <StatusBar barStyle="light-content" />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
        <ScrollView
          contentContainerStyle={{ flexGrow: 1 }}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={{ flex: 1, paddingHorizontal: 24, paddingTop: 24, paddingBottom: 40, minHeight: 640 }}>

            {/* Top row: lang switcher + login */}
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
              {/* Language toggle */}
              <View style={{
                flexDirection: "row", borderRadius: 10,
                borderWidth: 1, borderColor: S.border,
                overflow: "hidden",
              }}>
                {(["ru", "en"] as const).map((l) => (
                  <TouchableOpacity
                    key={l}
                    onPress={() => setLang(l)}
                    style={{
                      paddingHorizontal: 14, paddingVertical: 6,
                      backgroundColor: lang === l ? S.accent + "22" : "transparent",
                    }}
                  >
                    <Text style={{
                      color: lang === l ? S.accent : S.muted,
                      fontWeight: "700", fontSize: 13, textTransform: "uppercase",
                    }}>
                      {l}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <TouchableOpacity onPress={() => router.push("/(auth)/login")} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                <Text style={{ color: S.accent, fontWeight: "600", fontSize: 14 }}>{T.login[lang]}</Text>
              </TouchableOpacity>
            </View>

            {/* Logo */}
            <View style={{ alignItems: "center", marginBottom: 40 }}>
              <View style={{
                width: 92, height: 92, borderRadius: 28,
                backgroundColor: S.accent + "1A",
                borderWidth: 2, borderColor: S.accent + "55",
                alignItems: "center", justifyContent: "center", marginBottom: 20,
              }}>
                <Barbell size={44} color={S.accent} weight="light" />
              </View>
              <Text style={{ color: S.text, fontSize: 34, fontWeight: "900", letterSpacing: -1.5 }}>
                Forge
              </Text>
              <Text style={{ color: S.textSub, fontSize: 15, marginTop: 8, textAlign: "center", lineHeight: 21 }}>
                {T.subtitle[lang]}
              </Text>
            </View>

            {/* Features */}
            <View style={{ gap: 10, marginBottom: 40 }}>
              {T.features[lang].map((text, i) => (
                <View
                  key={i}
                  style={{
                    flexDirection: "row", alignItems: "center", gap: 14,
                    backgroundColor: S.card, borderRadius: 16, padding: 14,
                    borderWidth: 1, borderColor: S.border,
                  }}
                >
                  <View style={{
                    width: 42, height: 42, borderRadius: 12,
                    backgroundColor: S.accent + "18",
                    alignItems: "center", justifyContent: "center",
                  }}>
                    {icons[i]}
                  </View>
                  <Text style={{ color: S.textSub, fontSize: 14, flex: 1, lineHeight: 19 }}>{text}</Text>
                </View>
              ))}
            </View>

            {/* Name input */}
            <View style={{ marginBottom: 24 }}>
              <Text style={{ color: S.text, fontSize: 20, fontWeight: "800", letterSpacing: -0.3, marginBottom: 4 }}>
                {T.nameTitle[lang]}
              </Text>
              <Text style={{ color: S.textSub, fontSize: 13, marginBottom: 14 }}>
                {T.nameSub[lang]}
              </Text>
              <TextInput
                style={{
                  backgroundColor: S.card,
                  borderWidth: 1.5,
                  borderColor: trimmed ? S.accent : S.border,
                  borderRadius: 16,
                  paddingHorizontal: 18, paddingVertical: 15,
                  fontSize: 17, fontWeight: "600",
                  color: S.text,
                }}
                placeholder={T.placeholder[lang]}
                placeholderTextColor={S.muted}
                value={name}
                onChangeText={setName}
                autoCapitalize="words"
                returnKeyType="done"
                onSubmitEditing={proceed}
              />
            </View>

            {/* Button */}
            <TouchableOpacity
              onPress={proceed}
              activeOpacity={0.85}
              style={{
                backgroundColor: "#C7A86C",
                borderRadius: 16, paddingVertical: 17,
                alignItems: "center", marginBottom: 16,
              }}
            >
              <Text style={{ color: "#0D3A35", fontWeight: "800", fontSize: 17 }}>
                {trimmed ? T.btnName[lang](trimmed) : T.btnStart[lang]}
              </Text>
            </TouchableOpacity>

            <Text style={{ color: S.muted, fontSize: 12, textAlign: "center", lineHeight: 17 }}>
              {T.disclaimer[lang]}
            </Text>

          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
