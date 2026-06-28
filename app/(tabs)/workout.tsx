import { ScrollView, View, Text, TouchableOpacity } from "react-native";
import { router } from "expo-router";
import {
  Robot, Wrench, Lightning, ClockCounterClockwise,
  Files, Trophy, ArrowRight, CaretRight,
  Barbell, Flame, PersonSimpleRun, SunHorizon, Heartbeat, Flower, Leaf, Sparkle, Star,
  Heart, ArrowsOut, ArrowsOutSimple,
} from "phosphor-react-native";
import { useSettings } from "../../lib/settings-context";
import { MUSCLE_GROUP_CONFIG, MUSCLE_GROUP_EN } from "../../lib/exercise-data";
import { PROGRAMS } from "../../lib/programs-data";

// ─── Muscle group icon ───────────────────────────────────────────────────────
function MuscleGroupIcon({ group, color }: { group: string; color: string }) {
  const props = { size: 28, color, weight: "light" as const };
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

// ─── Program icon by ID ───────────────────────────────────────────────────────
function ProgramIcon({ id, color }: { id: string; color: string }) {
  const props = { size: 20, color, weight: "light" as const };
  switch (id) {
    case "plank-30":            return <Lightning {...props} weight="fill" />;
    case "pushup-100":          return <Barbell {...props} />;
    case "abs-14":              return <Flame {...props} weight="fill" />;
    case "fullbody-30":         return <Trophy {...props} />;
    case "legs-21":             return <PersonSimpleRun {...props} />;
    case "fullbody-beginner":   return <Barbell {...props} />;
    case "morning-7":           return <SunHorizon {...props} />;
    case "glutes-28":           return <Heartbeat {...props} />;
    case "waist-hips-21":       return <Flower {...props} />;
    case "slim-flexible-21":    return <Leaf {...props} />;
    case "anticellulite-14":    return <Sparkle {...props} weight="fill" />;
    case "womens-body-30":      return <Star {...props} weight="fill" />;
    default:                    return <Barbell {...props} />;
  }
}

// ─── Action row button (Forge card) ──────────────────────────────────────────
function ActionCard({
  icon, title, subtitle, onPress, primary = false, S,
}: {
  icon: React.ReactNode; title: string; subtitle: string;
  onPress: () => void; primary?: boolean; S: any;
}) {
  return (
    <TouchableOpacity
      activeOpacity={0.85}
      onPress={onPress}
      style={{
        backgroundColor: primary ? "#C7A86C" : S.card,
        borderRadius: 20, padding: 18,
        flexDirection: "row", alignItems: "center", gap: 16,
        borderWidth: primary ? 0 : 1,
        borderColor: S.border,
        shadowColor: primary ? S.accent : "#000",
        shadowOffset: { width: 0, height: primary ? 8 : 10 },
        shadowOpacity: primary ? 0.22 : 0.18,
        shadowRadius: primary ? 20 : 26, elevation: 4,
      }}
    >
      <View style={{
        width: 44, height: 44, borderRadius: 13, alignItems: "center", justifyContent: "center",
        backgroundColor: primary ? "rgba(13,58,53,0.2)" : "rgba(199,168,108,0.1)",
        borderWidth: 1, borderColor: primary ? "rgba(13,58,53,0.15)" : "rgba(199,168,108,0.16)",
      }}>
        {icon}
      </View>
      <View style={{ flex: 1 }}>
        <Text style={{
          fontFamily: "HankenGrotesk_600SemiBold", fontSize: 15,
          color: primary ? "#0D3A35" : S.text, letterSpacing: -0.01,
        }}>
          {title}
        </Text>
        <Text style={{
          fontFamily: "HankenGrotesk_400Regular", fontSize: 12,
          color: primary ? "rgba(13,58,53,0.65)" : S.muted, marginTop: 2,
        }}>
          {subtitle}
        </Text>
      </View>
      <CaretRight size={15} color={primary ? "rgba(13,58,53,0.5)" : S.muted} weight="light" />
    </TouchableOpacity>
  );
}

// ─── Difficulty dots ──────────────────────────────────────────────────────────
function DifficultyDots({ level, S }: { level: number; S: any }) {
  return (
    <View style={{ flexDirection: "row", gap: 4 }}>
      {[1, 2, 3, 4, 5].map((i) => (
        <View key={i} style={{
          width: 5, height: 5, borderRadius: 3,
          backgroundColor: i <= level ? S.accent : `${S.accent}40`,
        }} />
      ))}
    </View>
  );
}

// ─── Main screen ──────────────────────────────────────────────────────────────
export default function WorkoutScreen() {
  const { colors: S, t, lang } = useSettings();
  const ru = lang === "ru";

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: S.bg }}
      contentContainerStyle={{ paddingTop: 58, paddingBottom: 48 }}
      showsVerticalScrollIndicator={false}
    >

      {/* ── Header ── */}
      <View style={{ paddingHorizontal: 22, marginBottom: 22 }}>
        <Text style={{
          fontFamily: "HankenGrotesk_500Medium", fontSize: 10,
          letterSpacing: 2.2, textTransform: "uppercase",
          color: S.muted,
        }}>
          {ru ? "Тренинг" : "Training"}
        </Text>
        <Text style={{
          fontFamily: "Newsreader_400Regular", fontSize: 28,
          lineHeight: 31, color: S.text, letterSpacing: -0.3, marginTop: 9,
        }}>
          {t("workout.title")}
        </Text>
      </View>

      {/* ── Quick actions ── */}
      <View style={{ paddingHorizontal: 22, gap: 12, marginBottom: 28 }}>

        <ActionCard
          icon={<Lightning size={20} color="#0D3A35" weight="fill" />}
          title={ru ? "Начать тренировку" : "Start Workout"}
          subtitle={ru ? "Свободная тренировка" : "Free session"}
          onPress={() => router.push("/workout/active")}
          primary
          S={S}
        />

        <ActionCard
          icon={<Robot size={20} color={S.accent} weight="light" />}
          title={ru ? "AI Тренер" : "AI Coach"}
          subtitle={ru ? "Советы · техника · программы" : "Advice · technique · programs"}
          onPress={() => router.push("/coach" as any)}
          S={S}
        />

        <ActionCard
          icon={<Wrench size={20} color={S.accent} weight="light" />}
          title={ru ? "Конструктор тренировки" : "Workout Builder"}
          subtitle={ru ? "Выбери упражнения и цель" : "Pick exercises and goal"}
          onPress={() => router.push("/workout/builder")}
          S={S}
        />

        <View style={{ flexDirection: "row", gap: 12 }}>
          <TouchableOpacity
            activeOpacity={0.85}
            onPress={() => router.push("/workout/history")}
            style={{
              flex: 1, backgroundColor: S.card, borderRadius: 20,
              padding: 16, gap: 10,
              borderWidth: 1, borderColor: S.border,
            }}
          >
            <ClockCounterClockwise size={19} color={S.accent} weight="light" />
            <Text style={{ fontFamily: "HankenGrotesk_600SemiBold", fontSize: 14, color: S.text }}>
              {ru ? "История" : "History"}
            </Text>
            <Text style={{ fontFamily: "HankenGrotesk_400Regular", fontSize: 11, color: S.muted }}>
              {ru ? "Все тренировки" : "All sessions"}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.85}
            onPress={() => router.push("/workout/templates" as any)}
            style={{
              flex: 1, backgroundColor: S.card, borderRadius: 20,
              padding: 16, gap: 10,
              borderWidth: 1, borderColor: S.border,
            }}
          >
            <Files size={19} color={S.accent} weight="light" />
            <Text style={{ fontFamily: "HankenGrotesk_600SemiBold", fontSize: 14, color: S.text }}>
              {ru ? "Шаблоны" : "Templates"}
            </Text>
            <Text style={{ fontFamily: "HankenGrotesk_400Regular", fontSize: 11, color: S.muted }}>
              {ru ? "Быстрый старт" : "Quick start"}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.85}
            onPress={() => router.push("/workout/records" as any)}
            style={{
              flex: 1, backgroundColor: S.card, borderRadius: 20,
              padding: 16, gap: 10,
              borderWidth: 1, borderColor: S.border,
            }}
          >
            <Trophy size={19} color={S.accent} weight="light" />
            <Text style={{ fontFamily: "HankenGrotesk_600SemiBold", fontSize: 14, color: S.text }}>
              {ru ? "Рекорды" : "Records"}
            </Text>
            <Text style={{ fontFamily: "HankenGrotesk_400Regular", fontSize: 11, color: S.muted }}>
              {ru ? "Личные рекорды" : "Personal bests"}
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* ── Programs ── */}
      <View style={{ marginBottom: 28 }}>
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingHorizontal: 22, marginBottom: 14 }}>
          <Text style={{ fontFamily: "HankenGrotesk_600SemiBold", fontSize: 14, color: S.text, letterSpacing: -0.01 }}>
            {ru ? "Программы" : "Programs"}
          </Text>
          <TouchableOpacity onPress={() => router.push("/workout/programs")} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
            <Text style={{ fontFamily: "HankenGrotesk_500Medium", fontSize: 11, letterSpacing: 0.3, color: `${S.accent}DD` }}>
              {ru ? "Все →" : "All →"}
            </Text>
          </TouchableOpacity>
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 22, gap: 12 }}>
          {PROGRAMS.map((prog) => (
            <TouchableOpacity
              key={prog.id}
              activeOpacity={0.85}
              onPress={() => router.push({ pathname: "/workout/program-detail", params: { programId: prog.id } })}
              style={{
                width: 190, backgroundColor: S.card, borderRadius: 20,
                borderWidth: 1, borderColor: S.border, padding: 18, gap: 10,
                shadowColor: "#000", shadowOffset: { width: 0, height: 10 },
                shadowOpacity: 0.18, shadowRadius: 26, elevation: 4,
              }}
            >
              <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" }}>
                <View style={{
                  width: 40, height: 40, borderRadius: 12, alignItems: "center", justifyContent: "center",
                  backgroundColor: "rgba(199,168,108,0.1)", borderWidth: 1, borderColor: "rgba(199,168,108,0.16)",
                }}>
                  <ProgramIcon id={prog.id} color={prog.accent} />
                </View>
                <View style={{ backgroundColor: "rgba(199,168,108,0.12)", borderRadius: 20, paddingHorizontal: 8, paddingVertical: 4 }}>
                  <Text style={{ fontFamily: "HankenGrotesk_600SemiBold", fontSize: 10, color: S.accent }}>
                    {prog.days} {ru ? "дней" : "days"}
                  </Text>
                </View>
              </View>
              <Text style={{ fontFamily: "HankenGrotesk_600SemiBold", fontSize: 15, color: S.text, letterSpacing: -0.3 }}>
                {ru ? prog.name : prog.nameEn}
              </Text>
              <Text style={{ fontFamily: "HankenGrotesk_400Regular", fontSize: 12, color: S.muted }} numberOfLines={2}>
                {ru ? prog.subtitle : prog.subtitleEn}
              </Text>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                <DifficultyDots level={prog.difficulty} S={S} />
                <Text style={{ fontFamily: "HankenGrotesk_400Regular", fontSize: 10, color: S.muted }}>
                  {prog.sessionsPerWeek}× {ru ? "в нед." : "per wk"}
                </Text>
              </View>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {/* ── Exercise library ── */}
      <View style={{ paddingHorizontal: 22 }}>
        <Text style={{
          fontFamily: "HankenGrotesk_500Medium", fontSize: 10,
          letterSpacing: 2.2, textTransform: "uppercase",
          color: S.muted, marginBottom: 14,
        }}>
          {t("workout.library")}
        </Text>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 12 }}>
          {Object.keys(MUSCLE_GROUP_CONFIG).map((group) => {
            const cfg = MUSCLE_GROUP_CONFIG[group];
            return (
              <TouchableOpacity
                key={group}
                activeOpacity={0.85}
                onPress={() => router.push({ pathname: "/workout/exercises", params: { group } })}
                style={{
                  width: "47%", backgroundColor: S.card, borderRadius: 20,
                  borderWidth: 1, borderColor: S.border, padding: 17,
                }}
              >
                <View style={{ marginBottom: 10 }}>
                  <MuscleGroupIcon group={group} color={cfg.accent} />
                </View>
                <Text style={{ fontFamily: "HankenGrotesk_600SemiBold", fontSize: 14, color: S.accent }}>
                  {ru ? group : (MUSCLE_GROUP_EN[group] ?? group)}
                </Text>
                <Text style={{ fontFamily: "HankenGrotesk_400Regular", fontSize: 12, color: S.muted, marginTop: 3 }}>
                  {t("workout.viewExercises")}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

    </ScrollView>
  );
}
