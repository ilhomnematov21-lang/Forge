import { useCallback, useEffect } from "react";
import { View, Text, ScrollView, TouchableOpacity, Image, AppState } from "react-native";
import { Alert } from "../../components/ForgeAlert";
import Svg, { Circle } from "react-native-svg";
import { router, useFocusEffect } from "expo-router";
import { Barbell, ArrowRight, Fire, Drop, Scales, Lightning, Footprints, Heartbeat, Moon } from "phosphor-react-native";
import { AnimatedPressable } from "../../components/AnimatedIcon";
import { useQueryClient } from "@tanstack/react-query";
import { useSettings } from "../../lib/settings-context";
import { PROGRAMS } from "../../lib/programs-data";
import { ACHIEVEMENTS } from "../../lib/achievements";
import { useProfile } from "../../hooks/use-profile";
import { useTodayFoodSummary } from "../../hooks/use-today-food";
import { useTodayWaterMl } from "../../hooks/use-today-water";
import { useTodayWorkouts } from "../../hooks/use-today-workouts";
import { useWorkoutStreak } from "../../hooks/use-workout-streak";
import { useActiveChallenge, useDismissChallenge } from "../../hooks/use-active-challenge";
import { useAchievementCount } from "../../hooks/use-achievements";
import { useWorkoutBonus } from "../../hooks/use-workout-bonus";
import { useHealthToday } from "../../hooks/use-health-today";
import { autoSyncHealth } from "../../lib/health-sync";
import { ScreenLoader } from "../../components/ScreenStates";
import type { UserProgramProgress } from "../../types/database";

// ─── Quotes ───────────────────────────────────────────────────────────────────
const QUOTES = [
  { ru: "Тело достигает того, во что верит разум.",             en: "Your body achieves what your mind believes.",      author: "Napoleon Hill" },
  { ru: "Не считай дни — заставь дни считаться.",               en: "Don't count the days, make the days count.",       author: "Muhammad Ali"  },
  { ru: "Дисциплина важнее мотивации.",                         en: "Discipline beats motivation every time.",          author: "Jocko Willink" },
  { ru: "Лучшая тренировка — та, которую ты сделал.",           en: "The best workout is the one you actually did.",    author: "Unknown"       },
  { ru: "Боль временна. Гордость навсегда.",                    en: "Pain is temporary. Pride is forever.",             author: "Unknown"       },
  { ru: "Чем труднее борьба — тем слаще победа.",               en: "The harder the battle, the sweeter the victory.", author: "Napoleon"      },
  { ru: "Маленький прогресс каждый день — огромный результат.", en: "Small progress every day adds up to big results.", author: "Unknown"       },
];
function getQuote(lang: "ru" | "en") {
  const day = Math.floor((Date.now() - new Date(new Date().getFullYear(), 0, 0).getTime()) / 86400000);
  const q = QUOTES[day % QUOTES.length];
  return { text: lang === "ru" ? q.ru : q.en, author: q.author };
}
function fmt(n: number) { return n.toLocaleString("en-US"); }

// ─── Calorie ring ─────────────────────────────────────────────────────────────
function CalorieRing({ consumed, goal, S, lang }: { consumed: number; goal: number; S: any; lang: "ru" | "en" }) {
  const SIZE = 130; const SW = 9; const R = (SIZE - SW) / 2; const CIRC = 2 * Math.PI * R;
  const pct = goal > 0 ? Math.min(consumed / goal, 1) : 0;
  return (
    <View style={{ width: SIZE, height: SIZE, alignItems: "center", justifyContent: "center" }}>
      <Svg width={SIZE} height={SIZE} style={{ position: "absolute", transform: [{ rotate: "-90deg" }] }}>
        <Circle cx={SIZE / 2} cy={SIZE / 2} r={R} stroke={S.border} strokeWidth={SW} fill="none" />
        {consumed > 0 && (
          <Circle cx={SIZE / 2} cy={SIZE / 2} r={R} stroke={S.accent} strokeWidth={SW} fill="none"
            strokeDasharray={`${CIRC} ${CIRC}`} strokeDashoffset={CIRC * (1 - pct)} strokeLinecap="round" />
        )}
      </Svg>
      <View style={{ alignItems: "center" }}>
        <Text style={{ fontFamily: "Newsreader_400Regular", fontSize: 35, lineHeight: 38, color: S.text, fontVariant: ["tabular-nums"] }}>
          {fmt(consumed)}
        </Text>
        <Text style={{ fontFamily: "HankenGrotesk_500Medium", fontSize: 9.5, letterSpacing: 1.6, textTransform: "uppercase", color: S.muted, marginTop: 4 }}>
          {lang === "ru" ? "потреблено" : "kcal eaten"}
        </Text>
      </View>
    </View>
  );
}

// ─── Mini macro bar ───────────────────────────────────────────────────────────
function MacroBar({ label, grams, goal, barColor, S, lang }: { label: string; grams: number; goal: number; barColor: string; S: any; lang: "ru" | "en" }) {
  const pct = goal > 0 ? Math.min(grams / goal, 1) * 100 : 0;
  return (
    <View style={{ gap: 5 }}>
      <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
        <Text style={{ fontFamily: "HankenGrotesk_500Medium", fontSize: 11, color: S.textSub }}>{label}</Text>
        <Text style={{ fontFamily: "HankenGrotesk_500Medium", fontSize: 11, color: S.muted, fontVariant: ["tabular-nums"] }}>{grams}{lang === "ru" ? "г" : "g"}</Text>
      </View>
      <View style={{ height: 4, borderRadius: 4, backgroundColor: S.border, overflow: "hidden" }}>
        <View style={{ height: 4, borderRadius: 4, width: `${pct}%`, backgroundColor: barColor }} />
      </View>
    </View>
  );
}

// ─── Challenge widget ─────────────────────────────────────────────────────────
function ChallengeWidget({ progress, S, lang, onDismiss }: {
  progress: UserProgramProgress; S: any; lang: "ru" | "en"; onDismiss: () => void;
}) {
  const prog = PROGRAMS.find(p => p.id === progress.program_id);
  if (!prog) return null;
  const doneDays = progress.days_completed.length;
  const totalDays = prog.days;
  const pct = totalDays > 0 ? Math.min(doneDays / totalDays, 1) : 0;

  function handleDismiss() {
    Alert.alert(
      lang === "ru" ? "Завершить челлендж?" : "Finish challenge?",
      lang === "ru" ? "Прогресс сохранится, но виджет пропадёт." : "Progress is saved, but widget will be removed.",
      [
        { text: lang === "ru" ? "Отмена" : "Cancel", style: "cancel" },
        { text: lang === "ru" ? "Завершить" : "Finish", style: "destructive", onPress: onDismiss },
      ],
    );
  }

  return (
    <TouchableOpacity
      activeOpacity={0.85}
      onPress={() => router.push({ pathname: "/workout/program-detail", params: { programId: prog.id } } as any)}
      style={{ backgroundColor: S.card, borderRadius: 20, borderWidth: 1, borderColor: `${S.accent}44`, padding: 18, gap: 12 }}
    >
      <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
        <Text style={{ fontFamily: "HankenGrotesk_500Medium", fontSize: 10, letterSpacing: 2.2, textTransform: "uppercase", color: S.muted, flex: 1 }}>
          {lang === "ru" ? "Активный челлендж" : "Active challenge"}
        </Text>
        <Text style={{ fontFamily: "Newsreader_400Regular", fontSize: 19, color: S.accent, fontVariant: ["tabular-nums"] }}>
          {doneDays}/{totalDays}
        </Text>
        <TouchableOpacity onPress={(e) => { e.stopPropagation(); handleDismiss(); }} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
          <Text style={{ color: S.muted, fontSize: 18 }}>×</Text>
        </TouchableOpacity>
      </View>
      <Text style={{ fontFamily: "Newsreader_400Regular", fontSize: 22, color: S.text, letterSpacing: -0.01 }}>{prog.name}</Text>
      <View style={{ height: 5, borderRadius: 5, backgroundColor: S.border, overflow: "hidden" }}>
        <View style={{ height: 5, borderRadius: 5, backgroundColor: S.accent, width: `${pct * 100}%` }} />
      </View>
      <Text style={{ fontFamily: "HankenGrotesk_400Regular", fontSize: 13, color: S.textSub }}>
        {lang === "ru"
          ? doneDays < totalDays ? `День ${doneDays + 1} — продолжить →` : "Завершено!"
          : doneDays < totalDays ? `Day ${doneDays + 1} — continue →` : "Completed!"}
      </Text>
    </TouchableOpacity>
  );
}

// ─── Main screen ──────────────────────────────────────────────────────────────
export default function DashboardScreen() {
  const { colors: S, lang, workoutSync } = useSettings();
  const queryClient = useQueryClient();

  // ── Queries ──
  const { data: profile,         isLoading: loadingProfile } = useProfile();
  const { data: todayFood,       isLoading: loadingFood }    = useTodayFoodSummary();
  const { data: waterMl = 0 }                               = useTodayWaterMl();
  const { data: todayWork }                                  = useTodayWorkouts();
  const { data: streak = 0 }                                 = useWorkoutStreak();
  const { data: activeChallenge }                            = useActiveChallenge();
  const { data: unlockedCount = 0 }                          = useAchievementCount();
  const { data: workoutBonus }                               = useWorkoutBonus(workoutSync);
  const { data: healthToday }                                = useHealthToday();

  const dismissChallenge = useDismissChallenge();

  const isLoading = loadingProfile || loadingFood;

  // ── Refetch on screen focus ──
  useFocusEffect(useCallback(() => {
    queryClient.invalidateQueries({ queryKey: ["food_logs"] });
    queryClient.invalidateQueries({ queryKey: ["water_logs"] });
    queryClient.invalidateQueries({ queryKey: ["workouts"] });
    queryClient.invalidateQueries({ queryKey: ["workout_streak"] });
    queryClient.invalidateQueries({ queryKey: ["active_challenge"] });
    queryClient.invalidateQueries({ queryKey: ["achievement_count"] });
    if (workoutSync) queryClient.invalidateQueries({ queryKey: ["workout_bonus"] });
    queryClient.invalidateQueries({ queryKey: ["health_today"] });

    // Тихая автосинхронизация здоровья — без похода в настройки
    autoSyncHealth().then((synced) => {
      if (synced) queryClient.invalidateQueries({ queryKey: ["health_today"] });
    });
  }, [queryClient, workoutSync]));

  // Автосинхронизация при возврате приложения из фона
  useEffect(() => {
    const sub = AppState.addEventListener("change", (state) => {
      if (state === "active") {
        autoSyncHealth().then((synced) => {
          if (synced) queryClient.invalidateQueries({ queryKey: ["health_today"] });
        });
      }
    });
    return () => sub.remove();
  }, [queryClient]);

  // ── Greeting ──
  const now      = new Date();
  const hour     = now.getHours();
  const greetRu  = hour < 12 ? "Доброе утро," : hour < 17 ? "Добрый день," : "Добрый вечер,";
  const greetEn  = hour < 12 ? "Good morning," : hour < 17 ? "Good afternoon," : "Good evening,";
  const greetLead = lang === "ru" ? greetRu : greetEn;
  const dateLabel = now.toLocaleDateString(lang === "ru" ? "ru-RU" : "en-US", { weekday: "long", day: "numeric", month: "long" });
  const quote = getQuote(lang);

  // ── Derived values ──
  const baseKcal    = profile?.daily_calories_goal ?? 0;
  const baseProtein = profile?.daily_protein_goal  ?? (baseKcal > 0 ? Math.round(baseKcal * 0.30 / 4) : 180);
  const baseFat     = profile?.daily_fat_goal      ?? (baseKcal > 0 ? Math.round(baseKcal * 0.25 / 9) : 70);
  const baseCarbs   = profile?.daily_carbs_goal    ?? (baseKcal > 0 ? Math.round(baseKcal * 0.45 / 4) : 240);
  // При цели похудения не добавляем надбавку — дефицит калорий должен сохраняться
  const applyBonus  = !!workoutBonus && profile?.goal !== "lose_weight";
  const goalKcal    = baseKcal    + (applyBonus ? (workoutBonus?.bonusKcal    ?? 0) : 0);
  const goalProtein = baseProtein + (applyBonus ? (workoutBonus?.bonusProtein ?? 0) : 0);
  const consumed    = todayFood?.calories ?? 0;
  const remaining   = Math.max(goalKcal - consumed, 0);

  const name     = profile?.name ?? (lang === "ru" ? "спортсмен" : "athlete");
  const initials = name.split(" ").map((w: string) => w[0]).slice(0, 2).join("").toUpperCase();
  const weight   = profile?.weight_kg;

  const workoutLabel = !todayWork?.count
    ? "—"
    : `${todayWork.totalMin} ${lang === "ru" ? "мин" : "min"}`;

  if (isLoading) return <ScreenLoader />;

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: S.bg }}
      contentContainerStyle={{ paddingTop: 58, paddingHorizontal: 22, paddingBottom: 40, gap: 18 }}
      showsVerticalScrollIndicator={false}
    >
      {/* ── Header ── */}
      <View style={{ flexDirection: "row", alignItems: "flex-start", justifyContent: "space-between", gap: 12 }}>
        <View style={{ flex: 1 }}>
          <Text style={{ fontFamily: "HankenGrotesk_500Medium", fontSize: 11, letterSpacing: 2.4, textTransform: "uppercase", color: S.muted }}>
            {dateLabel}
          </Text>
          <Text style={{ fontFamily: "Newsreader_400Regular", fontSize: 30, lineHeight: 34, color: S.text, letterSpacing: -0.3, marginTop: 11 }}>
            {greetLead}{"\n"}
            <Text style={{ fontStyle: "italic" }}>{name}</Text>
          </Text>
        </View>
        <TouchableOpacity
          activeOpacity={0.8}
          onPress={() => router.push("/(tabs)/profile")}
          style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: S.card2, borderWidth: 1, borderColor: S.border, alignItems: "center", justifyContent: "center", overflow: "hidden" }}
        >
          {profile?.avatar_url ? (
            <Image source={{ uri: profile.avatar_url }} style={{ width: 44, height: 44, borderRadius: 22 }} />
          ) : (
            <Text style={{ fontFamily: "HankenGrotesk_500Medium", fontSize: 14, color: S.textSub, letterSpacing: 0.5 }}>
              {initials || "?"}
            </Text>
          )}
        </TouchableOpacity>
      </View>

      {/* ── Calorie ring card ── */}
      <TouchableOpacity
        activeOpacity={0.85}
        onPress={() => router.push("/(tabs)/nutrition")}
        style={{
          backgroundColor: S.card, borderWidth: 1,
          borderColor: workoutBonus ? `${S.accent}44` : S.border,
          borderRadius: 20, padding: 22,
          flexDirection: "row", gap: 18, alignItems: "center",
          shadowColor: "#000", shadowOffset: { width: 0, height: 14 }, shadowOpacity: 0.22, shadowRadius: 34, elevation: 8,
        }}
      >
        <CalorieRing consumed={consumed} goal={goalKcal} S={S} lang={lang} />
        <View style={{ flex: 1, gap: 13 }}>
          <View>
            <Text style={{ fontFamily: "HankenGrotesk_400Regular", fontSize: 12, letterSpacing: 0.3, color: S.textSub }}>
              {lang === "ru" ? "Остаток сегодня" : "Remaining today"}
            </Text>
            <Text style={{ fontFamily: "Newsreader_400Regular", fontSize: 23, color: S.text, marginTop: 2, fontVariant: ["tabular-nums"] }}>
              {fmt(remaining)}{" "}
              <Text style={{ fontFamily: "HankenGrotesk_400Regular", fontSize: 12, color: S.muted }}>{lang === "ru" ? "ккал" : "kcal"}</Text>
            </Text>
          </View>
          <MacroBar label={lang === "ru" ? "Белки" : "Protein"}    grams={todayFood?.protein ?? 0} goal={goalProtein} barColor={S.protein} S={S} lang={lang} />
          <MacroBar label={lang === "ru" ? "Углеводы" : "Carbs"}   grams={todayFood?.carbs ?? 0}   goal={baseCarbs}   barColor={S.carbs} S={S} lang={lang} />
          <MacroBar label={lang === "ru" ? "Жиры" : "Fat"}         grams={todayFood?.fat ?? 0}     goal={baseFat}     barColor={S.fat} S={S} lang={lang} />
        </View>
      </TouchableOpacity>

      {/* ── Workout bonus badge ── */}
      {workoutBonus && profile?.goal !== "lose_weight" && (
        <TouchableOpacity
          activeOpacity={0.75}
          onPress={() => Alert.alert(
            "⚡ " + (lang === "ru" ? "Надбавка за тренировку" : "Workout bonus"),
            lang === "ru"
              ? `+${workoutBonus.bonusKcal} ккал · +${workoutBonus.bonusProtein}г белка\n\n${workoutBonus.explanation}`
              : `+${workoutBonus.bonusKcal} kcal · +${workoutBonus.bonusProtein}g protein\n\n${workoutBonus.explanation}`,
            [{ text: lang === "ru" ? "Понятно" : "Got it" }]
          )}
          style={{ flexDirection: "row", alignItems: "center", gap: 8, backgroundColor: `${S.accent}15`, borderWidth: 1, borderColor: `${S.accent}44`, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 10, alignSelf: "flex-start" }}
        >
          <Lightning size={16} color={S.accent} weight="fill" />
          <Text style={{ fontFamily: "HankenGrotesk_500Medium", fontSize: 13, color: S.accent }}>
            +{workoutBonus.bonusKcal} {lang === "ru" ? "ккал · +" : "kcal · +"}{workoutBonus.bonusProtein} {lang === "ru" ? "г белка" : "g protein"}
          </Text>
        </TouchableOpacity>
      )}

      {/* ── Health stats strip ── */}
      {healthToday && (healthToday.steps !== null || healthToday.heartRate !== null || healthToday.sleepHours !== null) && (
        <TouchableOpacity
          activeOpacity={0.85}
          onPress={() => router.push("/health" as any)}
          style={{ backgroundColor: S.card, borderRadius: 20, borderWidth: 1, borderColor: S.border, paddingHorizontal: 18, paddingVertical: 14 }}
        >
          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
            <Text style={{ fontFamily: "HankenGrotesk_500Medium", fontSize: 10, letterSpacing: 2.2, textTransform: "uppercase", color: S.muted }}>
              {lang === "ru" ? "Здоровье сегодня" : "Health today"}
            </Text>
            <ArrowRight size={14} color={S.muted} weight="light" />
          </View>
          <View style={{ flexDirection: "row", gap: 12 }}>
            {healthToday.steps !== null && (
              <View style={{ flex: 1, alignItems: "center", gap: 5 }}>
                <Footprints size={20} color={S.green} weight="light" />
                <Text style={{ fontFamily: "Newsreader_400Regular", fontSize: 17, color: S.text, fontVariant: ["tabular-nums"] }}>
                  {healthToday.steps.toLocaleString("ru-RU")}
                </Text>
                <Text style={{ fontFamily: "HankenGrotesk_400Regular", fontSize: 10, color: S.muted }}>
                  {lang === "ru" ? "шагов" : "steps"}
                </Text>
              </View>
            )}
            {healthToday.heartRate !== null && (
              <View style={{ flex: 1, alignItems: "center", gap: 5 }}>
                <Heartbeat size={20} color={S.red} weight="light" />
                <Text style={{ fontFamily: "Newsreader_400Regular", fontSize: 17, color: S.text, fontVariant: ["tabular-nums"] }}>
                  {healthToday.heartRate}
                </Text>
                <Text style={{ fontFamily: "HankenGrotesk_400Regular", fontSize: 10, color: S.muted }}>
                  {lang === "ru" ? "уд/мин" : "bpm"}
                </Text>
              </View>
            )}
            {healthToday.sleepHours !== null && (
              <View style={{ flex: 1, alignItems: "center", gap: 5 }}>
                <Moon size={20} color={S.blue} weight="light" />
                <Text style={{ fontFamily: "Newsreader_400Regular", fontSize: 17, color: S.text, fontVariant: ["tabular-nums"] }}>
                  {healthToday.sleepHours.toFixed(1)}
                </Text>
                <Text style={{ fontFamily: "HankenGrotesk_400Regular", fontSize: 10, color: S.muted }}>
                  {lang === "ru" ? "ч сна" : "h sleep"}
                </Text>
              </View>
            )}
          </View>
        </TouchableOpacity>
      )}

      {/* ── Today's Training card ── */}
      <View style={{ backgroundColor: S.card, borderRadius: 20, padding: 20, borderWidth: 1, borderColor: S.border, shadowColor: "#000", shadowOffset: { width: 0, height: 14 }, shadowOpacity: 0.22, shadowRadius: 34, elevation: 8 }}>
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
          <Text style={{ fontFamily: "HankenGrotesk_500Medium", fontSize: 10, letterSpacing: 2.2, textTransform: "uppercase", color: S.muted }}>
            {lang === "ru" ? "Тренировка сегодня" : "Today's Training"}
          </Text>
          <Barbell size={21} color={S.accent} weight="light" />
        </View>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8, marginTop: 11 }}>
          <Text style={{ fontFamily: "Newsreader_400Regular", fontSize: 24, color: S.text, letterSpacing: -0.3 }}>
            {streak > 0
              ? (lang === "ru" ? `${streak}-й день подряд` : `${streak}-day streak`)
              : (lang === "ru" ? "Начни тренировку" : "Start a session")}
          </Text>
          {streak > 0 && <Fire size={20} color={S.orange} weight="fill" />}
        </View>
        <Text style={{ fontFamily: "HankenGrotesk_400Regular", fontSize: 13, color: S.textSub, marginTop: 4 }}>
          {todayWork?.count
            ? (lang === "ru" ? `${todayWork.totalMin} мин сегодня · отличная работа` : `${todayWork.totalMin} min today · great work`)
            : (lang === "ru" ? "Нажми, чтобы начать" : "Tap to begin")}
        </Text>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 12, marginTop: 17 }}>
          <View style={{ flex: 1, height: 5, borderRadius: 5, backgroundColor: S.border, overflow: "hidden" }}>
            <View style={{ height: 5, borderRadius: 5, backgroundColor: S.accent, width: todayWork?.count ? "100%" : "0%" }} />
          </View>
          <Text style={{ fontFamily: "HankenGrotesk_500Medium", fontSize: 12, color: S.muted, fontVariant: ["tabular-nums"] }}>
            {todayWork?.count ? workoutLabel : "—"}
          </Text>
        </View>
        <AnimatedPressable
          onPress={() => router.push("/workout/active")}
          style={{ marginTop: 17, height: 48, borderRadius: 16, backgroundColor: "#C7A86C", flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, shadowColor: "#C7A86C", shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.22, shadowRadius: 20, elevation: 4 }}
        >
          <Text style={{ fontFamily: "HankenGrotesk_600SemiBold", fontSize: 15, color: "#0D3A35", letterSpacing: 0.2 }}>
            {lang === "ru" ? "Начать тренировку" : "Start Workout"}
          </Text>
          <ArrowRight size={18} color="#0D3A35" weight="light" />
        </AnimatedPressable>
      </View>

      {/* ── Active challenge ── */}
      {activeChallenge && (
        <ChallengeWidget
          progress={activeChallenge}
          S={S}
          lang={lang}
          onDismiss={() => dismissChallenge.mutate(activeChallenge.id)}
        />
      )}

      {/* ── Stat tiles ── */}
      <View style={{ flexDirection: "row", gap: 14 }}>
        <TouchableOpacity
          activeOpacity={0.85}
          onPress={() => router.push("/(tabs)/nutrition")}
          style={{ flex: 1, backgroundColor: S.card, borderRadius: 20, borderWidth: 1, borderColor: S.border, padding: 17 }}
        >
          <Drop size={22} color={S.water} weight="light" />
          <Text style={{ fontFamily: "Newsreader_400Regular", fontSize: 25, color: S.text, marginTop: 12, fontVariant: ["tabular-nums"] }}>
            {(waterMl / 1000).toFixed(1)}
          </Text>
          <Text style={{ fontFamily: "HankenGrotesk_500Medium", fontSize: 11, letterSpacing: 0.4, color: S.muted, marginTop: 2 }}>
            {lang === "ru" ? "литров · вода" : "liters · water"}
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          activeOpacity={0.85}
          onPress={() => router.push("/(tabs)/progress")}
          style={{ flex: 1, backgroundColor: S.card, borderRadius: 20, borderWidth: 1, borderColor: S.border, padding: 17 }}
        >
          <Scales size={22} color={S.accent} weight="light" />
          <Text style={{ fontFamily: "Newsreader_400Regular", fontSize: 25, color: S.text, marginTop: 12, fontVariant: ["tabular-nums"] }}>
            {weight ? `${weight}` : "—"}
          </Text>
          <Text style={{ fontFamily: "HankenGrotesk_500Medium", fontSize: 11, letterSpacing: 0.4, color: S.muted, marginTop: 2 }}>
            {weight ? (lang === "ru" ? "кг · вес" : "kg · weight") : (lang === "ru" ? "Задай вес" : "Set weight")}
          </Text>
        </TouchableOpacity>
      </View>

      {/* ── Achievements card ── */}
      <TouchableOpacity
        activeOpacity={0.85}
        onPress={() => router.push("/profile/achievements")}
        style={{ backgroundColor: S.card, borderRadius: 20, borderWidth: 1, borderColor: S.border, padding: 18, shadowColor: "#000", shadowOffset: { width: 0, height: 10 }, shadowOpacity: 0.18, shadowRadius: 26, elevation: 4 }}
      >
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 12 }}>
          <View>
            <Text style={{ fontFamily: "HankenGrotesk_500Medium", fontSize: 10, letterSpacing: 2.2, textTransform: "uppercase", color: S.muted }}>
              {lang === "ru" ? "Достижения" : "Achievements"}
            </Text>
            <Text style={{ fontFamily: "Newsreader_400Regular", fontSize: 22, color: S.text, marginTop: 5, letterSpacing: -0.2 }}>
              {unlockedCount}
              <Text style={{ fontSize: 16, color: S.muted }}> / {ACHIEVEMENTS.length}</Text>
            </Text>
          </View>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
            <Text style={{ fontFamily: "Newsreader_400Regular", fontSize: 22, color: S.accent }}>
              {ACHIEVEMENTS.length > 0 ? Math.round((unlockedCount / ACHIEVEMENTS.length) * 100) : 0}%
            </Text>
            <Text style={{ fontSize: 18, color: S.muted }}>→</Text>
          </View>
        </View>
        <View style={{ height: 5, borderRadius: 5, backgroundColor: S.border, overflow: "hidden" }}>
          <View style={{ height: 5, borderRadius: 5, backgroundColor: S.accent, width: `${ACHIEVEMENTS.length > 0 ? (unlockedCount / ACHIEVEMENTS.length) * 100 : 0}%` }} />
        </View>
      </TouchableOpacity>

      {/* ── Quote of the day ── */}
      <View style={{ backgroundColor: S.card2, borderRadius: 20, borderWidth: 1, borderColor: S.border, padding: 20 }}>
        <Text style={{ fontFamily: "HankenGrotesk_500Medium", fontSize: 10, letterSpacing: 2.2, textTransform: "uppercase", color: S.muted, marginBottom: 10 }}>
          {lang === "ru" ? "Цитата дня" : "Quote of the day"}
        </Text>
        <Text style={{ fontFamily: "Newsreader_400Regular_Italic", fontSize: 15, lineHeight: 22, color: S.text }}>
          &ldquo;{quote.text}&rdquo;
        </Text>
        <Text style={{ fontFamily: "HankenGrotesk_400Regular", fontSize: 12, color: S.muted, marginTop: 10 }}>
          — {quote.author}
        </Text>
      </View>
    </ScrollView>
  );
}
