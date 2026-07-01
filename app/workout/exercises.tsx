import { View, Text, ScrollView, TouchableOpacity } from "react-native";
import { router, useLocalSearchParams, Stack } from "expo-router";
import {
  Barbell, Flame, PersonSimpleRun, SunHorizon, Heartbeat,
  Leaf, Lightning, Heart, ArrowsOut, ArrowsOutSimple, Flower,
} from "phosphor-react-native";
import { getExercisesByGroup, MUSCLE_GROUP_CONFIG, MUSCLE_GROUP_EN } from "../../lib/exercise-data";
import { useSettings } from "../../lib/settings-context";

const GROUP_ACCENT: Record<string, string> = {
  "Грудь":    "#38bdf8",
  "Спина":    "#818cf8",
  "Ноги":     "#4ade80",
  "Плечи":    "#fb923c",
  "Руки":     "#f472b6",
  "Пресс":    "#fbbf24",
  "Ягодицы":  "#ec4899",
  "Кардио":   "#f87171",
  "Разминка": "#2dd4bf",
  "Заминка":  "#c084fc",
};

function MuscleGroupIcon({ group, color, size = 32 }: { group: string; color: string; size?: number }) {
  const props = { size, color, weight: "light" as const };
  switch (group) {
    case "Грудь":    return <Heart {...props} />;
    case "Спина":    return <ArrowsOut {...props} />;
    case "Ноги":     return <PersonSimpleRun {...props} />;
    case "Плечи":    return <ArrowsOutSimple {...props} />;
    case "Руки":     return <Barbell {...props} />;
    case "Пресс":    return <Lightning {...props} weight="fill" />;
    case "Ягодицы":  return <Flame {...props} weight="fill" />;
    case "Кардио":   return <Heartbeat {...props} />;
    case "Разминка": return <SunHorizon {...props} />;
    case "Заминка":  return <Leaf {...props} />;
    default:         return <Barbell {...props} />;
  }
}

export default function ExercisesScreen() {
  const { colors: C, lang } = useSettings();
  const { group } = useLocalSearchParams<{ group: string }>();
  const exercises = getExercisesByGroup(group ?? "");
  const accent    = group ? (GROUP_ACCENT[group] ?? C.accent) : C.accent;
  const groupLabel = group ? (lang === "ru" ? group : (MUSCLE_GROUP_EN[group] ?? group)) : "";

  return (
    <>
      <Stack.Screen options={{
        title: groupLabel || (lang === "ru" ? "Упражнения" : "Exercises"),
        headerStyle: { backgroundColor: C.bg },
        headerTintColor: C.text,
        headerTitleStyle: { fontWeight: "800" },
      }} />
      <ScrollView style={{ flex: 1, backgroundColor: C.bg }} contentContainerStyle={{ paddingBottom: 40 }}>

        {/* Group header */}
        {group && (
          <View style={{
            paddingHorizontal: 24, paddingTop: 28, paddingBottom: 24,
            backgroundColor: C.card,
            borderBottomWidth: 1, borderColor: accent + "33",
          }}>
            <View style={{
              width: 60, height: 60, borderRadius: 18,
              backgroundColor: accent + "1A",
              alignItems: "center", justifyContent: "center",
              marginBottom: 12,
              borderWidth: 1, borderColor: accent + "40",
            }}>
              <MuscleGroupIcon group={group} color={accent} size={30} />
            </View>
            <Text style={{ color: accent, fontSize: 24, fontWeight: "800" }}>{groupLabel}</Text>
            <Text style={{ color: C.muted, fontSize: 13, marginTop: 4 }}>
              {exercises.length} {lang === "ru" ? "упражнений" : "exercises"}
            </Text>
          </View>
        )}

        {/* Exercise list */}
        <View style={{ paddingHorizontal: 16, paddingTop: 16, gap: 10 }}>
          {exercises.map((ex) => {
            const a = GROUP_ACCENT[ex.muscleGroup] ?? accent;
            return (
              <TouchableOpacity
                key={ex.name}
                style={{
                  backgroundColor: C.card, borderRadius: 18,
                  borderWidth: 1, borderColor: C.border, padding: 16,
                }}
                onPress={() => router.push({ pathname: "/workout/exercise-detail", params: { name: ex.name } })}
                activeOpacity={0.7}
              >
                <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
                  <View style={{ flex: 1, marginRight: 12 }}>
                    <Text style={{ color: C.text, fontWeight: "600", fontSize: 15 }}>{lang === "ru" ? ex.name : ex.nameEn}</Text>
                    <Text style={{ color: C.muted, fontSize: 13, marginTop: 3 }} numberOfLines={2}>
                      {lang === "ru" ? ex.description : ex.descriptionEn}
                    </Text>
                  </View>
                  <Text style={{ color: C.muted, fontSize: 20 }}>›</Text>
                </View>

                <View style={{ flexDirection: "row", gap: 8, marginTop: 12 }}>
                  <View style={{ backgroundColor: a + "22", borderRadius: 10, paddingHorizontal: 12, paddingVertical: 6 }}>
                    <Text style={{ color: a, fontSize: 12, fontWeight: "600" }}>
                      {ex.defaultSets} {lang === "ru" ? "подхода" : "sets"}
                    </Text>
                  </View>
                  <View style={{ backgroundColor: C.card2, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 6 }}>
                    <Text style={{ color: C.textSub, fontSize: 12, fontWeight: "600" }}>
                      {ex.defaultReps} {lang === "ru" ? "повторов" : "reps"}
                    </Text>
                  </View>
                </View>
              </TouchableOpacity>
            );
          })}
        </View>
      </ScrollView>
    </>
  );
}
