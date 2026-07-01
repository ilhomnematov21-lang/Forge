import { View, Text, ScrollView, TouchableOpacity, Linking } from "react-native";
import { router, useLocalSearchParams, Stack } from "expo-router";
import {
  Barbell, Flame, PersonSimpleRun, SunHorizon, Heartbeat,
  Leaf, Lightning, Heart, ArrowsOut, ArrowsOutSimple,
  YoutubeLogo, Plus, ListBullets, CheckCircle,
} from "phosphor-react-native";
import { getExerciseByName, MUSCLE_GROUP_EN } from "../../lib/exercise-data";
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

function MuscleGroupIcon({ group, color, size = 48 }: { group: string; color: string; size?: number }) {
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

export default function ExerciseDetailScreen() {
  const { colors: C, lang } = useSettings();
  const { name } = useLocalSearchParams<{ name: string }>();
  const ex     = getExerciseByName(name ?? "");
  const accent = ex ? (GROUP_ACCENT[ex.muscleGroup] ?? C.accent) : C.accent;

  if (!ex) {
    return (
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: C.bg }}>
        <Text style={{ color: C.muted }}>{lang === "ru" ? "Упражнение не найдено" : "Exercise not found"}</Text>
      </View>
    );
  }

  const videoUrl = `https://www.youtube.com/results?search_query=${encodeURIComponent(ex.videoQuery)}`;
  const groupLabel = lang === "ru" ? ex.muscleGroup : (MUSCLE_GROUP_EN[ex.muscleGroup] ?? ex.muscleGroup);

  return (
    <>
      <Stack.Screen options={{
        title: lang === "ru" ? ex.name : ex.nameEn,
        headerStyle: { backgroundColor: C.bg },
        headerTintColor: C.text,
        headerTitleStyle: { fontWeight: "800" },
      }} />
      <ScrollView style={{ flex: 1, backgroundColor: C.bg }} contentContainerStyle={{ paddingBottom: 40 }}>

        {/* Header */}
        <View style={{
          paddingHorizontal: 24, paddingTop: 28, paddingBottom: 24,
          backgroundColor: C.card,
          borderBottomWidth: 1, borderColor: accent + "33",
        }}>
          <View style={{
            width: 72, height: 72, borderRadius: 20,
            backgroundColor: accent + "1A",
            alignItems: "center", justifyContent: "center",
            marginBottom: 14,
            borderWidth: 1, borderColor: accent + "40",
          }}>
            <MuscleGroupIcon group={ex.muscleGroup} color={accent} size={40} />
          </View>
          <Text style={{ color: accent, fontSize: 24, fontWeight: "800" }}>{lang === "ru" ? ex.name : ex.nameEn}</Text>
          <Text style={{ color: C.muted, fontSize: 13, marginTop: 4 }}>{groupLabel}</Text>

          <View style={{ flexDirection: "row", gap: 12, marginTop: 16 }}>
            <View style={{
              backgroundColor: C.card2, borderRadius: 14,
              paddingHorizontal: 18, paddingVertical: 12,
              borderWidth: 1, borderColor: accent + "44",
            }}>
              <Text style={{ color: C.muted, fontSize: 11 }}>{lang === "ru" ? "Подходов" : "Sets"}</Text>
              <Text style={{ color: accent, fontSize: 24, fontWeight: "800", marginTop: 2 }}>{ex.defaultSets}</Text>
            </View>
            <View style={{
              backgroundColor: C.card2, borderRadius: 14,
              paddingHorizontal: 18, paddingVertical: 12,
              borderWidth: 1, borderColor: accent + "44",
            }}>
              <Text style={{ color: C.muted, fontSize: 11 }}>{lang === "ru" ? "Повторений" : "Reps"}</Text>
              <Text style={{ color: accent, fontSize: 24, fontWeight: "800", marginTop: 2 }}>{ex.defaultReps}</Text>
            </View>
          </View>
        </View>

        <View style={{ paddingHorizontal: 16, paddingTop: 16, gap: 12 }}>

          {/* Описание */}
          <View style={{ backgroundColor: C.card, borderRadius: 20, borderWidth: 1, borderColor: C.border, padding: 18 }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 10 }}>
              <ListBullets size={18} color={C.accent} weight="bold" />
              <Text style={{ color: C.text, fontWeight: "700", fontSize: 15 }}>
                {lang === "ru" ? "Описание" : "Description"}
              </Text>
            </View>
            <Text style={{ color: C.textSub, lineHeight: 22, fontSize: 14 }}>{lang === "ru" ? ex.description : ex.descriptionEn}</Text>
          </View>

          {/* Техника */}
          <View style={{ backgroundColor: C.card, borderRadius: 20, borderWidth: 1, borderColor: C.border, padding: 18 }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 14 }}>
              <CheckCircle size={18} color={C.green} weight="bold" />
              <Text style={{ color: C.text, fontWeight: "700", fontSize: 15 }}>
                {lang === "ru" ? "Техника выполнения" : "Technique"}
              </Text>
            </View>
            {(lang === "ru" ? ex.tips : ex.tipsEn).map((tip, i) => (
              <View key={i} style={{ flexDirection: "row", gap: 12, marginBottom: 12 }}>
                <View style={{
                  width: 26, height: 26, borderRadius: 13,
                  backgroundColor: accent + "22",
                  alignItems: "center", justifyContent: "center",
                  marginTop: 1, flexShrink: 0,
                }}>
                  <Text style={{ color: accent, fontSize: 12, fontWeight: "800" }}>{i + 1}</Text>
                </View>
                <Text style={{ color: C.textSub, flex: 1, lineHeight: 20, fontSize: 14 }}>{tip}</Text>
              </View>
            ))}
          </View>

          {/* YouTube */}
          <TouchableOpacity
            style={{
              backgroundColor: "#c4302b18", borderRadius: 18,
              paddingVertical: 16, flexDirection: "row",
              alignItems: "center", justifyContent: "center", gap: 10,
              borderWidth: 1, borderColor: "#c4302b44",
            }}
            onPress={() => Linking.openURL(videoUrl)}
          >
            <YoutubeLogo size={22} color="#f87171" weight="fill" />
            <Text style={{ color: "#f87171", fontWeight: "700", fontSize: 15 }}>
              {lang === "ru" ? "Смотреть технику на YouTube" : "Watch on YouTube"}
            </Text>
          </TouchableOpacity>

          {/* Добавить в тренировку */}
          <TouchableOpacity
            style={{ backgroundColor: C.accent, borderRadius: 18, paddingVertical: 16, alignItems: "center", flexDirection: "row", justifyContent: "center", gap: 8 }}
            onPress={() => router.push({ pathname: "/workout/active", params: { addExercise: ex.name } })}
          >
            <Plus size={18} color={C.bg} weight="bold" />
            <Text style={{ color: C.bg, fontWeight: "800", fontSize: 15 }}>
              {lang === "ru" ? "Добавить в тренировку" : "Add to workout"}
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </>
  );
}
