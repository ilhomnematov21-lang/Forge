import { useState, useCallback } from "react";
import { View, Text, ScrollView, TouchableOpacity, ActivityIndicator } from "react-native";
import { router, Stack, useFocusEffect } from "expo-router";
import { supabase } from "../../lib/supabase";
import { useSettings } from "../../lib/settings-context";
import { ACHIEVEMENTS, achievementName, achievementDesc } from "../../lib/achievements";

export default function AchievementsScreen() {
  const { colors: S, lang } = useSettings();
  const ru = lang === "ru";
  const [unlocked, setUnlocked] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);

  useFocusEffect(useCallback(() => {
    (async () => {
      setLoading(true);
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { setLoading(false); return; }
      const { data } = await supabase
        .from("user_achievements")
        .select("key")
        .eq("user_id", user.id);
      setUnlocked(new Set((data ?? []).map((r: any) => r.key)));
      setLoading(false);
    })();
  }, []));

  const unlockedCount = ACHIEVEMENTS.filter(a => unlocked.has(a.key)).length;

  return (
    <View style={{ flex: 1, backgroundColor: S.bg }}>
      <Stack.Screen options={{ headerShown: false }} />

      {/* Header */}
      <View style={{ flexDirection: "row", alignItems: "center", paddingHorizontal: 16, paddingTop: 60, paddingBottom: 8 }}>
        <TouchableOpacity onPress={() => router.back()} hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }} style={{ marginRight: 16 }}>
          <Text style={{ color: S.text, fontSize: 22 }}>←</Text>
        </TouchableOpacity>
        <Text style={{ color: S.text, fontSize: 22, fontWeight: "800", letterSpacing: -0.5, flex: 1 }}>
          {ru ? "Достижения" : "Achievements"}
        </Text>
      </View>

      {loading ? (
        <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
          <ActivityIndicator color={S.accent} />
        </View>
      ) : (
        <ScrollView contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 48 }}>
          {/* Progress bar */}
          <View style={{ backgroundColor: S.card, borderRadius: 18, borderWidth: 1, borderColor: S.border, padding: 16, marginVertical: 16 }}>
            <View style={{ flexDirection: "row", justifyContent: "space-between", marginBottom: 8 }}>
              <Text style={{ color: S.textSub, fontSize: 13 }}>{ru ? "Получено" : "Unlocked"}</Text>
              <Text style={{ color: S.accent, fontWeight: "700", fontSize: 13 }}>
                {unlockedCount} / {ACHIEVEMENTS.length}
              </Text>
            </View>
            <View style={{ backgroundColor: S.border, borderRadius: 4, height: 6, overflow: "hidden" }}>
              <View style={{
                backgroundColor: S.accent, height: 6, borderRadius: 4,
                width: `${ACHIEVEMENTS.length > 0 ? (unlockedCount / ACHIEVEMENTS.length) * 100 : 0}%`,
              }} />
            </View>
          </View>

          <View style={{ gap: 10 }}>
            {ACHIEVEMENTS.map((a) => {
              const done = unlocked.has(a.key);
              return (
                <View
                  key={a.key}
                  style={{
                    backgroundColor: done ? S.accent + "12" : S.card,
                    borderRadius: 18, borderWidth: 1,
                    borderColor: done ? S.accent + "44" : S.border,
                    padding: 16, flexDirection: "row", alignItems: "center", gap: 14,
                  }}
                >
                  <View style={{
                    width: 50, height: 50, borderRadius: 16,
                    backgroundColor: done ? S.accent + "22" : S.card2,
                    alignItems: "center", justifyContent: "center",
                    opacity: done ? 1 : 0.4,
                  }}>
                    <Text style={{ fontSize: 26 }}>{a.emoji}</Text>
                  </View>

                  <View style={{ flex: 1 }}>
                    <Text style={{ color: done ? S.text : S.muted, fontWeight: "700", fontSize: 15 }}>
                      {achievementName(a, lang)}
                    </Text>
                    <Text style={{ color: S.muted, fontSize: 12, marginTop: 2, lineHeight: 17 }}>
                      {achievementDesc(a, lang)}
                    </Text>
                  </View>

                  {done && (
                    <View style={{ backgroundColor: S.accent + "22", borderRadius: 10, paddingHorizontal: 8, paddingVertical: 4 }}>
                      <Text style={{ color: S.accent, fontSize: 12, fontWeight: "700" }}>✓</Text>
                    </View>
                  )}
                </View>
              );
            })}
          </View>
        </ScrollView>
      )}
    </View>
  );
}
