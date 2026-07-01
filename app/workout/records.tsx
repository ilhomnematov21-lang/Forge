import { useState, useCallback } from "react";
import { View, Text, ScrollView, TouchableOpacity } from "react-native";
import { router, Stack, useFocusEffect } from "expo-router";
import { Trophy, ArrowLeft } from "phosphor-react-native";
import { supabase } from "../../lib/supabase";
import { useSettings } from "../../lib/settings-context";
import { getExerciseByName } from "../../lib/exercise-data";
import { SkeletonBox } from "../../components/SkeletonBox";

interface PRRow {
  id: string;
  exercise_name: string;
  weight_kg: number | null;
  reps: number | null;
  one_rm: number | null;
  achieved_at: string;
}

export default function RecordsScreen() {
  const { colors: S, lang } = useSettings();
  const ru = lang === "ru";
  const [records, setRecords] = useState<PRRow[]>([]);
  const [loading, setLoading] = useState(true);

  useFocusEffect(useCallback(() => {
    (async () => {
      setLoading(true);
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { setLoading(false); return; }

      // Best (highest one_rm) record per exercise
      const { data } = await supabase
        .from("personal_records")
        .select("id, exercise_name, weight_kg, reps, one_rm, achieved_at")
        .eq("user_id", user.id)
        .order("achieved_at", { ascending: false });

      if (data) {
        // Keep only best record per exercise
        const best = new Map<string, PRRow>();
        for (const row of data as PRRow[]) {
          const cur = best.get(row.exercise_name);
          if (!cur || (row.one_rm ?? 0) > (cur.one_rm ?? 0)) {
            best.set(row.exercise_name, row);
          }
        }
        setRecords(Array.from(best.values()).sort((a, b) =>
          a.exercise_name.localeCompare(b.exercise_name)
        ));
      }
      setLoading(false);
    })();
  }, []));

  return (
    <View style={{ flex: 1, backgroundColor: S.bg }}>
      <Stack.Screen options={{ headerShown: false }} />

      {/* Header */}
      <View style={{ flexDirection: "row", alignItems: "center", paddingHorizontal: 16, paddingTop: 60, paddingBottom: 20 }}>
        <TouchableOpacity onPress={() => router.back()} hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }} style={{ marginRight: 16 }}>
          <ArrowLeft size={22} color={S.text} weight="light" />
        </TouchableOpacity>
        <Text style={{ color: S.text, fontSize: 22, fontWeight: "800", letterSpacing: -0.5, flex: 1 }}>
          {ru ? "Личные рекорды" : "Personal Records"}
        </Text>
        <Trophy size={22} color="#C7A86C" weight="fill" />
      </View>

      {loading ? (
        <ScrollView contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 48, gap: 10, paddingTop: 4 }}>
          {[1, 2, 3, 4].map(i => (
            <View key={i} style={{ backgroundColor: S.card, borderRadius: 20, borderWidth: 1, borderColor: S.border, padding: 16, flexDirection: "row", alignItems: "center", gap: 14 }}>
              <SkeletonBox width={40} height={40} borderRadius={12} />
              <View style={{ flex: 1, gap: 8 }}>
                <SkeletonBox height={15} width="55%" />
                <SkeletonBox height={11} width="35%" />
              </View>
              <View style={{ gap: 6, alignItems: "flex-end" }}>
                <SkeletonBox width={80} height={16} />
                <SkeletonBox width={60} height={22} borderRadius={8} />
              </View>
            </View>
          ))}
        </ScrollView>
      ) : records.length === 0 ? (
        <View style={{ flex: 1, alignItems: "center", justifyContent: "center", paddingHorizontal: 40 }}>
          <View style={{ width: 80, height: 80, borderRadius: 40, backgroundColor: "#C7A86C18", alignItems: "center", justifyContent: "center", marginBottom: 16 }}>
            <Trophy size={38} color="#C7A86C" weight="light" />
          </View>
          <Text style={{ color: S.text, fontSize: 18, fontWeight: "700", textAlign: "center" }}>
            {ru ? "Рекордов пока нет" : "No records yet"}
          </Text>
          <Text style={{ color: S.muted, fontSize: 14, textAlign: "center", marginTop: 8, lineHeight: 20 }}>
            {ru ? "Заверши тренировку с весами — рекорды появятся автоматически" : "Finish a weighted workout — records will appear automatically"}
          </Text>
        </View>
      ) : (
        <ScrollView contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 48, gap: 8 }}>
          <Text style={{ color: S.muted, fontSize: 12, fontWeight: "700", letterSpacing: 1, textTransform: "uppercase", marginBottom: 4 }}>
            {records.length} {ru ? "упражнений" : "exercises"}
          </Text>

          {records.map((rec) => (
            <View
              key={rec.exercise_name}
              style={{
                backgroundColor: S.card, borderRadius: 20,
                borderWidth: 1, borderColor: S.border,
                padding: 16, flexDirection: "row", alignItems: "center",
              }}
            >
              <View style={{ width: 40, height: 40, borderRadius: 12, backgroundColor: "#C7A86C18", alignItems: "center", justifyContent: "center", marginRight: 14 }}>
                <Trophy size={20} color="#C7A86C" weight="fill" />
              </View>

              <View style={{ flex: 1 }}>
                <Text style={{ color: S.text, fontWeight: "700", fontSize: 15 }}>
                  {ru ? rec.exercise_name : (getExerciseByName(rec.exercise_name)?.nameEn ?? rec.exercise_name)}
                </Text>
                <Text style={{ color: S.muted, fontSize: 12, marginTop: 2 }}>
                  {new Date(rec.achieved_at).toLocaleDateString(ru ? "ru-RU" : "en-US", { day: "numeric", month: "short", year: "numeric" })}
                </Text>
              </View>

              <View style={{ alignItems: "flex-end", gap: 4 }}>
                {rec.weight_kg && rec.reps ? (
                  <Text style={{ color: S.text, fontWeight: "800", fontSize: 16, fontVariant: ["tabular-nums"] }}>
                    {rec.weight_kg} {ru ? "кг" : "kg"} × {rec.reps}
                  </Text>
                ) : rec.weight_kg ? (
                  <Text style={{ color: S.text, fontWeight: "800", fontSize: 16 }}>
                    {rec.weight_kg} {ru ? "кг" : "kg"}
                  </Text>
                ) : null}
                {rec.one_rm && (
                  <View style={{ backgroundColor: S.accent + "22", borderRadius: 8, paddingHorizontal: 8, paddingVertical: 3 }}>
                    <Text style={{ color: S.accent, fontSize: 11, fontWeight: "700" }}>
                      1RM ~{rec.one_rm} {ru ? "кг" : "kg"}
                    </Text>
                  </View>
                )}
              </View>
            </View>
          ))}
        </ScrollView>
      )}
    </View>
  );
}
