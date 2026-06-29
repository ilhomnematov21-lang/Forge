import { useState } from "react";
import { View, Text, TouchableOpacity, ScrollView } from "react-native";
import { Stack } from "expo-router";
import { Lightning } from "phosphor-react-native";
import { useSettings, type Theme, type Lang } from "../lib/settings-context";

function Toggle({ value, onToggle, S }: { value: boolean; onToggle: () => void; S: any }) {
  return (
    <TouchableOpacity
      onPress={onToggle}
      activeOpacity={0.8}
      style={{
        width: 46, height: 26, borderRadius: 12,
        backgroundColor: value ? S.accent : S.card2,
        borderWidth: 1, borderColor: value ? S.accent : S.border,
        justifyContent: "center",
        paddingHorizontal: 3,
      }}
    >
      <View style={{
        width: 20, height: 20, borderRadius: 8,
        backgroundColor: value ? "#14161A" : S.muted,
        alignSelf: value ? "flex-end" : "flex-start",
      }} />
    </TouchableOpacity>
  );
}


export default function SettingsScreen() {
  const {
    colors: S, theme, lang, workoutSync,
    setTheme, setLang, setWorkoutSync,
    t,
  } = useSettings();
  const ru = lang === "ru";

  const THEMES: { value: Theme; label: string; desc: string; icon: string }[] = [
    { value: "dark",  label: t("settings.dark"),  desc: t("settings.darkDesc"),  icon: "🌙" },
    { value: "light", label: t("settings.light"), desc: t("settings.lightDesc"), icon: "☀️" },
  ];

  const LANGS: { value: Lang; label: string; flag: string }[] = [
    { value: "ru", label: t("settings.ru"), flag: "RU" },
    { value: "en", label: t("settings.en"), flag: "EN" },
  ];

  return (
    <>
      <Stack.Screen options={{
        title: t("settings.title"),
        headerStyle: { backgroundColor: S.bg },
        headerTintColor: S.cyan,
        headerTitleStyle: { fontWeight: "700", color: S.text },
      }} />

      <ScrollView style={{ flex: 1, backgroundColor: S.bg }} contentContainerStyle={{ padding: 16, paddingBottom: 48 }}>

        {/* Тема */}
        <Text style={{ color: S.muted, fontSize: 12, fontWeight: "700", letterSpacing: 1, textTransform: "uppercase", marginBottom: 10, marginLeft: 4 }}>
          {t("settings.appearance")}
        </Text>
        <View style={{ backgroundColor: S.card, borderRadius: 20, borderWidth: 1, borderColor: S.border, padding: 4, marginBottom: 24 }}>
          {THEMES.map((item, i) => (
            <TouchableOpacity
              key={item.value}
              onPress={() => setTheme(item.value)}
              style={{
                flexDirection: "row", alignItems: "center", padding: 14, borderRadius: 16,
                backgroundColor: theme === item.value ? S.cyan + "22" : "transparent",
                borderWidth: theme === item.value ? 1 : 0,
                borderColor: S.cyan,
                marginBottom: i < THEMES.length - 1 ? 4 : 0,
              }}
            >
              <Text style={{ fontSize: 28, marginRight: 14 }}>{item.icon}</Text>
              <View style={{ flex: 1 }}>
                <Text style={{ color: theme === item.value ? S.cyan : S.text, fontWeight: "700", fontSize: 15 }}>
                  {item.label}
                </Text>
                <Text style={{ color: S.muted, fontSize: 12, marginTop: 2 }}>{item.desc}</Text>
              </View>
              <View style={{ width: 22, height: 22, borderRadius: 12, borderWidth: 2, borderColor: theme === item.value ? S.cyan : S.border, alignItems: "center", justifyContent: "center" }}>
                {theme === item.value && (
                  <View style={{ width: 12, height: 12, borderRadius: 6, backgroundColor: S.cyan }} />
                )}
              </View>
            </TouchableOpacity>
          ))}
        </View>

        {/* Синхронизация */}
        <Text style={{ color: S.muted, fontSize: 12, fontWeight: "700", letterSpacing: 1, textTransform: "uppercase", marginBottom: 10, marginLeft: 4, marginTop: 8 }}>
          {ru ? "Синхронизация" : "Sync"}
        </Text>
        <View style={{ backgroundColor: S.card, borderRadius: 20, borderWidth: 1, borderColor: S.border, padding: 4, marginBottom: 24 }}>
          <View style={{ flexDirection: "row", alignItems: "center", padding: 14, borderRadius: 16 }}>
            <Lightning size={28} color={S.accent} weight="light" style={{ marginRight: 14 }} />
            <View style={{ flex: 1 }}>
              <Text style={{ color: S.text, fontWeight: "700", fontSize: 15 }}>
                {ru ? "Тренировки и питание" : "Workouts & Nutrition"}
              </Text>
              <Text style={{ color: S.muted, fontSize: 12, marginTop: 2, lineHeight: 17 }}>
                {ru
                  ? "Повышает цель по калориям и белку\nв дни завершённых тренировок"
                  : "Increases calorie & protein goal\non days with completed workouts"}
              </Text>
            </View>
            <Toggle value={workoutSync} onToggle={() => setWorkoutSync(!workoutSync)} S={S} />
          </View>
        </View>

        {/* Язык */}
        <Text style={{ color: S.muted, fontSize: 12, fontWeight: "700", letterSpacing: 1, textTransform: "uppercase", marginBottom: 10, marginLeft: 4 }}>
          {t("settings.language")}
        </Text>
        <View style={{ backgroundColor: S.card, borderRadius: 20, borderWidth: 1, borderColor: S.border, padding: 4 }}>
          {LANGS.map((item, i) => (
            <TouchableOpacity
              key={item.value}
              onPress={() => setLang(item.value)}
              style={{
                flexDirection: "row", alignItems: "center", padding: 14, borderRadius: 16,
                backgroundColor: lang === item.value ? S.cyan + "22" : "transparent",
                borderWidth: lang === item.value ? 1 : 0,
                borderColor: S.cyan,
                marginBottom: i < LANGS.length - 1 ? 4 : 0,
              }}
            >
              <View style={{
                width: 40, height: 28, borderRadius: 6, marginRight: 14,
                backgroundColor: lang === item.value ? S.accent + "33" : S.card2,
                alignItems: "center", justifyContent: "center",
              }}>
                <Text style={{ fontSize: 12, fontWeight: "800", color: lang === item.value ? S.accent : S.muted, letterSpacing: 0.5 }}>
                  {item.flag}
                </Text>
              </View>
              <Text style={{ color: lang === item.value ? S.cyan : S.text, fontWeight: "700", fontSize: 16, flex: 1 }}>
                {item.label}
              </Text>
              <View style={{ width: 22, height: 22, borderRadius: 12, borderWidth: 2, borderColor: lang === item.value ? S.cyan : S.border, alignItems: "center", justifyContent: "center" }}>
                {lang === item.value && (
                  <View style={{ width: 12, height: 12, borderRadius: 6, backgroundColor: S.cyan }} />
                )}
              </View>
            </TouchableOpacity>
          ))}
        </View>

      </ScrollView>
    </>
  );
}
