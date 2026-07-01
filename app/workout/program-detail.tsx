import { useState, useCallback } from "react";
import { View, Text, ScrollView, TouchableOpacity, ActivityIndicator, Platform, Linking } from "react-native";
import { router, Stack, useLocalSearchParams, useFocusEffect } from "expo-router";
import { Play } from "phosphor-react-native";
import { useSettings } from "../../lib/settings-context";
import { PROGRAMS } from "../../lib/programs-data";
import { supabase } from "../../lib/supabase";
import { getExerciseByName, getVideoSearchUrl, MUSCLE_GROUP_EN } from "../../lib/exercise-data";

// ── Translation dictionaries for program day titles and focus ─────────────────

const DAY_SUFFIX_EN: Record<string, string> = {
  // plank program
  "Планка": "Plank",
  // pushup program — dynamic "Отжимания (N)" handled by regex below
  "Отжимания": "Push-ups",
  // abs program
  "Пресс — база": "Core Basics",
  "Боковой пресс": "Obliques",
  "Динамика": "Dynamics",
  "Нижний пресс": "Lower Core",
  "Выносливость": "Endurance",
  "Прогресс": "Progress",
  "Итог недели 1": "Week 1 Summary",
  "Пресс — интенсив": "Core Intensive",
  "Боковой + динамика": "Obliques + Dynamics",
  "Нижний + V": "Lower + V-ups",
  "Пик сложности": "Peak Difficulty",
  "Финальная зарядка": "Final Workout",
  "Финал 14 дней 🔥": "14-Day Finale 🔥",
  // morning workout
  "Пробуждение": "Wake-up",
  "Энергия": "Energy",
  "Верх тела": "Upper Body",
  "Низ тела": "Lower Body",
  "Кор": "Core",
  "Полная зарядка": "Full Workout",
  "Финал недели 🌅": "Week Finale 🌅",
  // legs program
  "Ноги": "Legs",
  "Ноги 🦵": "Legs 🦵",
  // fullbody-30
  "Ноги и Грудь": "Legs & Chest",
  "Спина и Плечи": "Back & Shoulders",
  "Руки и Пресс": "Arms & Core",
  "Ноги и Спина": "Legs & Back",
  "Грудь и Плечи": "Chest & Shoulders",
  // fullbody-beginner
  "Всё тело": "Full Body",
  "Финальная": "Final",
  "Финальная тренировка": "Final Workout",
  "Ноги и ягодицы": "Legs & Glutes",
  "Ноги и руки": "Legs & Arms",
  "Пресс и спина": "Core & Back",
  // glutes-28
  "Активация ягодиц": "Glute Activation",
  "Приседания и выпады": "Squats & Lunges",
  "Восстановление": "Recovery",
  "Ягодицы интенсив": "Glutes Intensive",
  "Отдых": "Rest",
  "Мостик и активация": "Bridge & Activation",
  "Выпады и приседания": "Lunges & Squats",
  "Полный комплекс": "Full Circuit",
  "Пиковая активация": "Peak Activation",
  "Прыжковые серии": "Jump Series",
  "Силовой блок": "Strength Block",
  "Комплексная тренировка": "Compound Workout",
  "Пик недели": "Week Peak",
  "Взрывной блок": "Power Block",
  "Финальный силовой": "Final Strength",
  "Финальный комплекс": "Final Circuit",
  "Финал 28 дней": "28-Day Finale",
  // waist-hips
  "Косые мышцы": "Obliques",
  "Бёдра и ягодицы": "Hips & Glutes",
  "Кор и талия": "Core & Waist",
  "Косые (интенсив)": "Obliques (Intensive)",
  "Бёдра (прогресс)": "Hips (Progress)",
  "Кор (сила)": "Core (Strength)",
  "Комплекс": "Circuit",
  "Максимум косых": "Max Obliques",
  "Финал бёдер": "Hips Finale",
  "Силовой кор": "Strength Core",
  "Взрывной нижний": "Explosive Lower",
  "Финал 21 дня": "21-Day Finale",
  // slim-flexible
  "Пробуждение тела": "Body Awakening",
  "Лёгкое кардио": "Light Cardio",
  "Йога-поток": "Yoga Flow",
  "Тонус тела": "Body Tone",
  "Растяжка + кор": "Stretch + Core",
  "Йога-сила": "Yoga Strength",
  "Кардио интенсив": "Cardio Intensive",
  "Глубокий поток": "Deep Flow",
  "Тонус (прогресс)": "Tone (Progress)",
  "Кор и гибкость": "Core & Flexibility",
  "Финальный поток": "Final Flow",
  "Кардио-финал": "Cardio Finale",
  "Глубокий поток 2": "Deep Flow 2",
  "Силовой финал": "Strength Finale",
  "Кор-финал": "Core Finale",
  // anticellulite
  "Плие и кик-бэки": "Pliés & Kickbacks",
  "Ягодицы + ноги": "Glutes + Legs",
  "Интенсив": "Intensive",
  "Кардио-блок": "Cardio Block",
  "Пик плие": "Plié Peak",
  "Финальный взрыв": "Final Blast",
  "Взрыв + сила": "Blast + Strength",
  "Кардио-взрыв": "Cardio Blast",
  "Финал 14 дней": "14-Day Finale",
  // womens-body-30
  "Верх (прогресс)": "Upper Body (Progress)",
  "Низ (прогресс)": "Lower Body (Progress)",
  "Кардио (интенсив)": "Cardio (Intensive)",
  "Полное тело": "Full Body",
  "Верх (сила)": "Upper Body (Strength)",
  "Низ (мощь)": "Lower Body (Power)",
  "Кор (пик)": "Core (Peak)",
  "Кардио": "Cardio",
  "Полное тело (сила)": "Full Body (Strength)",
  "Верх (финал)": "Upper Body (Final)",
  "Низ (финал)": "Lower Body (Final)",
  "Кор (финал)": "Core (Final)",
  "Финальное кардио": "Final Cardio",
  "Финал 30 дней": "30-Day Finale",
};

const FOCUS_SEGMENT_EN: Record<string, string> = {
  ...MUSCLE_GROUP_EN,
  // extra body parts
  "Квадрицепс": "Quads",
  "Бёдра": "Hips",
  "Косые": "Obliques",
  "Талия": "Waist",
  "Низ": "Lower",
  "Всё тело": "Full Body",
  // modifiers
  "Активация": "Activation",
  "Сила": "Strength",
  "Прогресс": "Progress",
  "Интенсив": "Intensive",
  "Максимум": "Maximum",
  "Финал": "Finale",
  "Рекорд": "Record",
  "Дренаж": "Drainage",
  "Взрыв": "Blast",
  "Пик": "Peak",
  "Жиросжигание": "Fat Burn",
  "Комплекс": "Circuit",
  "Подтяжка": "Tone",
  "Завершение": "Completion",
  "Перед финалом": "Pre-Final",
  "Восстановление": "Recovery",
  "Отдых": "Rest",
  "Растяжка": "Stretching",
  "Гибкость": "Flexibility",
  "Баланс": "Balance",
  "Кор": "Core",
  "Пресс": "Core",
  "Динамика": "Dynamics",
  "Выносливость": "Endurance",
  "Мощь": "Power",
  "База": "Basics",
  "Базовая": "Basics",
  // compound segments
  "Лёгкое начало": "Light Start",
  "Лёгкая растяжка": "Light Stretch",
  "Глубокое восстановление": "Deep Recovery",
  "Сумо": "Sumo",
  "Плиометрика": "Plyometrics",
  "Нижний пресс": "Lower Core",
  "Боковой пресс": "Obliques",
};

function translateDayTitle(title: string, lang: "ru" | "en"): string {
  if (lang === "ru") return title;
  // Replace "День N" → "Day N"
  const withDay = title.replace(/^День\s+(\d+)/, "Day $1");
  // Try to translate the suffix after " — "
  const dashIdx = withDay.indexOf(" — ");
  if (dashIdx === -1) return withDay;
  const prefix = withDay.slice(0, dashIdx + 3); // "Day N — "
  const suffix = title.slice(title.indexOf(" — ") + 3); // original Russian suffix
  // Handle "Отжимания (N)" pattern
  const pushupMatch = suffix.match(/^Отжимания\s*\((\d+)\)$/);
  if (pushupMatch) return `${prefix}Push-ups (${pushupMatch[1]})`;
  return prefix + (DAY_SUFFIX_EN[suffix] ?? suffix);
}

function translateFocus(focus: string, lang: "ru" | "en"): string {
  if (lang === "ru") return focus;
  // Handle "Грудь · Руки · N повт." pattern from pushup program
  const repsMatch = focus.match(/^(.+?)\s*·\s*(\d+)\s*повт\.$/);
  if (repsMatch) {
    const parts = repsMatch[1].split("·").map(s => {
      const k = s.trim();
      return FOCUS_SEGMENT_EN[k] ?? k;
    });
    return parts.join(" · ") + " · " + repsMatch[2] + " reps";
  }
  return focus.split("·").map(s => {
    const k = s.trim();
    return FOCUS_SEGMENT_EN[k] ?? k;
  }).join(" · ");
}
import type { ProgramDay, UserProgramProgress } from "../../types/database";

export default function ProgramDetailScreen() {
  const { colors: S, lang } = useSettings();
  const { programId } = useLocalSearchParams<{ programId: string }>();

  const prog = PROGRAMS.find(p => p.id === programId);

  const [days,         setDays]         = useState<ProgramDay[]>([]);
  const [progress,     setProgress]     = useState<UserProgramProgress | null>(null);
  const [loading,      setLoading]      = useState(true);
  const [starting,     setStarting]     = useState(false);
  const [expandedDays, setExpandedDays] = useState<Set<string>>(new Set());

  function toggleDay(dayId: string) {
    setExpandedDays(prev => {
      const next = new Set(prev);
      next.has(dayId) ? next.delete(dayId) : next.add(dayId);
      return next;
    });
  }

  useFocusEffect(useCallback(() => {
    if (!programId) return;
    (async () => {
      setLoading(true);
      const [{ data: daysData }, { data: { user } }] = await Promise.all([
        supabase.from("program_days").select("*").eq("program_id", programId).order("day_number"),
        supabase.auth.getUser(),
      ]);
      setDays((daysData ?? []) as ProgramDay[]);
      if (user) {
        const { data: p } = await supabase
          .from("user_program_progress")
          .select("*")
          .eq("user_id", user.id)
          .eq("program_id", programId)
          .eq("is_active", true)
          .order("last_activity_at", { ascending: false })
          .limit(1)
          .maybeSingle();
        setProgress(p as UserProgramProgress | null);
      }
      setLoading(false);
    })();
  }, [programId]));

  if (!prog) {
    return (
      <View style={{ flex: 1, backgroundColor: S.bg, alignItems: "center", justifyContent: "center" }}>
        <Stack.Screen options={{ headerShown: false }} />
        <Text style={{ color: S.muted }}>{lang === "ru" ? "Программа не найдена" : "Program not found"}</Text>
      </View>
    );
  }

  const doneSet  = new Set(progress?.days_completed ?? []);
  const nextDay  = days.find(d => !doneSet.has(d.day_number));
  const doneDays = doneSet.size;

  // Group days by week
  const weeks = new Map<number, ProgramDay[]>();
  for (const d of days) {
    if (!weeks.has(d.week_number)) weeks.set(d.week_number, []);
    weeks.get(d.week_number)!.push(d);
  }

  async function startDay(day: ProgramDay) {
    if (starting) return;
    setStarting(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      // Lazy enrollment: create progress row on first day start
      let progressId = progress?.id;
      if (!progressId) {
        const { data: newP, error } = await (supabase.from("user_program_progress") as any)
          .insert({
            user_id:          user.id,
            program_id:       programId!,
            started_at:       new Date().toISOString(),
            days_completed:   [],
            is_active:        true,
            last_activity_at: new Date().toISOString(),
          })
          .select()
          .single() as { data: UserProgramProgress | null; error: unknown };
        if (error || !newP) { setStarting(false); return; }
        progressId = newP.id;
        setProgress(newP);
      } else {
        await (supabase.from("user_program_progress") as any)
          .update({ last_activity_at: new Date().toISOString() })
          .eq("id", progressId)
          .eq("user_id", user.id);
      }

      // Create planned workout from day's exercises
      const { data: plan, error: planErr } = await (supabase.from("planned_workouts") as any)
        .insert({
          user_id:   user.id,
          source:    "program",
          title:     day.title,
          exercises: day.exercises as unknown,
        })
        .select()
        .single() as { data: { id: string } | null; error: unknown };
      if (planErr || !plan) { setStarting(false); return; }

      router.push({
        pathname: "/workout/active",
        params: {
          planId:            plan.id,
          programProgressId: progressId,
          programDay:        String(day.day_number),
        },
      });
    } finally {
      setStarting(false);
    }
  }

  return (
    <View style={{ flex: 1, backgroundColor: S.bg }}>
      <Stack.Screen options={{ headerShown: false }} />

      {/* Back */}
      <View style={{ paddingHorizontal: 16, paddingTop: 60, paddingBottom: 12 }}>
        <TouchableOpacity onPress={() => router.back()} hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}>
          <Text style={{ color: S.text, fontSize: 22 }}>←</Text>
        </TouchableOpacity>
      </View>

      {loading ? (
        <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
          <ActivityIndicator color={prog.accent} />
        </View>
      ) : (
        <ScrollView contentContainerStyle={{ paddingBottom: 140 }}>

          {/* ── Hero ─────────────────────────────────────────────────── */}
          <View style={{ paddingHorizontal: 20, paddingBottom: 24 }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 16, marginBottom: 16 }}>
              <View style={{ width: 64, height: 64, borderRadius: 18, backgroundColor: prog.accent + "22", alignItems: "center", justifyContent: "center" }}>
                <Text style={{ fontSize: 32 }}>{prog.emoji}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ color: S.text, fontSize: 22, fontWeight: "800", letterSpacing: -0.5 }}>
                  {lang === "ru" ? prog.name : prog.nameEn}
                </Text>
                <Text style={{ color: "#ababab", fontSize: 14, marginTop: 2 }}>{lang === "ru" ? prog.subtitle : prog.subtitleEn}</Text>
              </View>
            </View>

            {/* Progress bar for enrolled users */}
            {progress && (
              <View style={{ backgroundColor: S.card, borderRadius: 16, padding: 16, marginBottom: 16, borderWidth: 1, borderColor: S.border }}>
                <View style={{ flexDirection: "row", justifyContent: "space-between", marginBottom: 8 }}>
                  <Text style={{ color: S.textSub, fontSize: 13 }}>{lang === "ru" ? "Прогресс" : "Progress"}</Text>
                  <Text style={{ color: prog.accent, fontSize: 13, fontWeight: "700" }}>
                    {doneDays} / {prog.days} {lang === "ru" ? "дней" : "days"}
                  </Text>
                </View>
                <View style={{ backgroundColor: prog.accent + "33", borderRadius: 4, height: 6, overflow: "hidden" }}>
                  <View style={{
                    backgroundColor: prog.accent, height: 6, borderRadius: 4,
                    width: `${prog.days > 0 ? Math.round((doneDays / prog.days) * 100) : 0}%`,
                  }} />
                </View>
              </View>
            )}

            {/* Meta chips */}
            <View style={{ flexDirection: "row", gap: 8, flexWrap: "wrap", marginBottom: 14 }}>
              <Chip label={`${prog.days} ${lang === "ru" ? "дней" : "days"}`} accent={prog.accent} />
              <Chip label={`${prog.sessionsPerWeek}× ${lang === "ru" ? "в неделю" : "per week"}`} accent={prog.accent} />
              {(lang === "ru" ? prog.muscles : prog.musclesEn).map(m => <Chip key={m} label={m} accent={prog.accent} />)}
            </View>

            <Text style={{ color: S.textSub, fontSize: 14, lineHeight: 21 }}>
              {lang === "ru" ? prog.description : prog.descriptionEn}
            </Text>
          </View>

          {/* ── Week sections ─────────────────────────────────────────── */}
          {Array.from(weeks.entries()).map(([weekNum, weekDays]) => (
            <View key={weekNum} style={{ marginBottom: 12 }}>
              <Text style={{
                color: "#6b7280", fontSize: 12, fontWeight: "700",
                letterSpacing: 1, textTransform: "uppercase",
                paddingHorizontal: 20, marginBottom: 8,
              }}>
                {lang === "ru" ? "НЕДЕЛЯ" : "WEEK"} {weekNum}
              </Text>

              <View style={{ paddingHorizontal: 16, gap: 8 }}>
                {weekDays.map(day => {
                  const isDone = doneSet.has(day.day_number);
                  const isNext = nextDay?.id === day.id;
                  return (
                    <View
                      key={day.id}
                      style={{
                        backgroundColor: isDone ? prog.accent + "12" : S.card,
                        borderRadius: 16,
                        borderWidth: 1,
                        borderColor: isDone ? prog.accent + "44" : isNext ? prog.accent + "55" : S.border,
                        overflow: "hidden",
                      }}
                    >
                      {/* Row */}
                      <View style={{ flexDirection: "row", alignItems: "center", padding: 16, gap: 14 }}>
                        {/* Day badge */}
                        <View style={{
                          width: 40, height: 40, borderRadius: 12, flexShrink: 0,
                          backgroundColor: isDone ? prog.accent : isNext ? prog.accent + "22" : S.card2,
                          alignItems: "center", justifyContent: "center",
                        }}>
                          {isDone
                            ? <Text style={{ color: "#14161A", fontSize: 18, fontWeight: "800" }}>✓</Text>
                            : <Text style={{ color: isNext ? prog.accent : S.muted, fontSize: 14, fontWeight: "800" }}>
                                {day.day_number}
                              </Text>
                          }
                        </View>

                        <View style={{ flex: 1 }}>
                          <Text style={{
                            color: isDone ? S.text : isNext ? S.text : S.textSub,
                            fontWeight: "700", fontSize: 15,
                          }}>
                            {translateDayTitle(day.title, lang)}
                          </Text>
                          {day.focus && (
                            <Text style={{ color: S.muted, fontSize: 12, marginTop: 1 }}>{translateFocus(day.focus, lang)}</Text>
                          )}
                          <Text style={{ color: S.muted, fontSize: 11, marginTop: 2 }}>
                            {day.exercises.length} {lang === "ru" ? "упражнений" : "exercises"}
                          </Text>
                        </View>

                        {isNext && (
                          <View style={{ backgroundColor: prog.accent + "22", borderRadius: 8, paddingHorizontal: 8, paddingVertical: 4 }}>
                            <Text style={{ color: prog.accent, fontSize: 11, fontWeight: "700" }}>{lang === "ru" ? "Далее" : "Next"}</Text>
                          </View>
                        )}

                        <TouchableOpacity
                          onPress={() => toggleDay(day.id)}
                          hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
                        >
                          <Text style={{ color: S.muted, fontSize: 16, lineHeight: 16 }}>
                            {expandedDays.has(day.id) ? "▲" : "▼"}
                          </Text>
                        </TouchableOpacity>
                      </View>

                      {/* Expanded exercises list */}
                      {expandedDays.has(day.id) && (
                        <View style={{ borderTopWidth: 1, borderColor: S.border, paddingHorizontal: 14, paddingVertical: 10, gap: 2 }}>
                          {day.exercises.map((ex, i) => {
                            const info = getExerciseByName(ex.name);
                            return (
                              <View key={i} style={{ flexDirection: "row", alignItems: "center", paddingVertical: 5 }}>
                                <View style={{ width: 5, height: 5, borderRadius: 3, backgroundColor: prog.accent + "99", marginRight: 10, marginLeft: 2 }} />
                                <Text style={{ flex: 1, color: S.textSub, fontSize: 13, fontWeight: "600" }}>
                                  {lang === "ru" ? ex.name : (info?.nameEn ?? ex.name)}
                                </Text>
                                <Text style={{ color: S.muted, fontSize: 12, marginRight: 8 }}>
                                  {ex.defaultSets}×{ex.defaultReps}
                                </Text>
                                {info && (
                                  <TouchableOpacity
                                    onPress={() => Linking.openURL(getVideoSearchUrl(info.videoQuery))}
                                    style={{
                                      width: 30, height: 30, borderRadius: 8,
                                      backgroundColor: prog.accent + "20",
                                      alignItems: "center", justifyContent: "center",
                                    }}
                                    hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                                  >
                                    <Play size={13} color={prog.accent} weight="fill" />
                                  </TouchableOpacity>
                                )}
                              </View>
                            );
                          })}
                        </View>
                      )}
                    </View>
                  );
                })}
              </View>
            </View>
          ))}
        </ScrollView>
      )}

      {/* ── Bottom action ─────────────────────────────────────────────── */}
      {!loading && (
        <View style={{
          position: "absolute", bottom: 0, left: 0, right: 0,
          backgroundColor: S.bg, borderTopWidth: 1, borderColor: S.border,
          paddingHorizontal: 16, paddingTop: 12,
          paddingBottom: Platform.OS === "ios" ? 36 : 20,
        }}>
          {nextDay ? (
            <TouchableOpacity
              style={{ backgroundColor: prog.accent, borderRadius: 18, paddingVertical: 18, alignItems: "center" }}
              onPress={() => startDay(nextDay)}
              disabled={starting}
            >
              {starting
                ? <ActivityIndicator color="#14161A" />
                : <Text style={{ color: "#14161A", fontWeight: "800", fontSize: 16 }}>
                    {lang === "ru" ? `Начать день ${nextDay.day_number}` : `Start Day ${nextDay.day_number}`}
                  </Text>
              }
            </TouchableOpacity>
          ) : days.length > 0 ? (
            <View style={{ alignItems: "center", paddingVertical: 12 }}>
              <Text style={{ color: prog.accent, fontSize: 18, fontWeight: "800" }}>{lang === "ru" ? "🎉 Программа завершена!" : "🎉 Program complete!"}</Text>
              <Text style={{ color: S.muted, fontSize: 13, marginTop: 4 }}>{lang === "ru" ? `Все ${prog.days} дней выполнены` : `All ${prog.days} days done`}</Text>
            </View>
          ) : null}
        </View>
      )}
    </View>
  );
}

function Chip({ label, accent }: { label: string; accent: string }) {
  return (
    <View style={{ backgroundColor: accent + "18", borderRadius: 20, paddingHorizontal: 12, paddingVertical: 5 }}>
      <Text style={{ color: accent, fontSize: 12, fontWeight: "600" }}>{label}</Text>
    </View>
  );
}
