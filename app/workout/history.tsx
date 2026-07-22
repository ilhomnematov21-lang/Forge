import { useState, useCallback } from "react";
import { View, Text, ScrollView, TouchableOpacity, ActivityIndicator } from "react-native";
import { Alert } from "../../components/ForgeAlert";
import { router, Stack, useFocusEffect } from "expo-router";
import { Trash, Barbell } from "phosphor-react-native";
import { displayWorkoutTitle } from "../../lib/workout-title";
import { supabase } from "../../lib/supabase";
import { useSettings } from "../../lib/settings-context";
import { getExerciseByName } from "../../lib/exercise-data";

interface WorkoutRow {
  id: string;
  title: string | null;
  started_at: string;
  finished_at: string | null;
  duration_seconds: number | null;
}

interface ExerciseRow {
  workout_id: string;
  exercise_name: string;
  sets_count: number;
}

function fmtDuration(sec: number | null, lang: string) {
  if (!sec) return "—";
  const m = Math.round(sec / 60);
  if (m < 60) return lang === "ru" ? `${m} мин` : `${m} min`;
  return lang === "ru" ? `${Math.floor(m / 60)}ч ${m % 60}м` : `${Math.floor(m / 60)}h ${m % 60}m`;
}

function fmtDate(iso: string, lang: string) {
  return new Date(iso).toLocaleDateString(lang === "ru" ? "ru-RU" : "en-US", {
    day: "numeric", month: "long", year: "numeric",
  });
}

function fmtTime(iso: string) {
  return new Date(iso).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

// Группировка по дате (локальная дата)
function groupByDate(workouts: WorkoutRow[], lang: string): { dateLabel: string; items: WorkoutRow[] }[] {
  const map = new Map<string, WorkoutRow[]>();
  for (const w of workouts) {
    const d = new Date(w.started_at);
    const key = `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
    if (!map.has(key)) map.set(key, []);
    map.get(key)!.push(w);
  }
  return Array.from(map.entries()).map(([, items]) => ({
    dateLabel: fmtDate(items[0].started_at, lang),
    items,
  }));
}

export default function WorkoutHistoryScreen() {
  const { colors: S, lang } = useSettings();

  const [workouts,   setWorkouts]   = useState<WorkoutRow[]>([]);
  const [exercises,  setExercises]  = useState<ExerciseRow[]>([]);
  const [expanded,   setExpanded]   = useState<Set<string>>(new Set());
  const [loading,    setLoading]    = useState(true);
  const [page,       setPage]       = useState(0);
  const [hasMore,    setHasMore]    = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);

  const PAGE_SIZE = 20;

  const load = useCallback(async (pageNum: number, reset: boolean) => {
    if (reset) setLoading(true); else setLoadingMore(true);

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { setLoading(false); setLoadingMore(false); return; }

    const { data: rows } = await supabase
      .from("workouts")
      .select("id, title, started_at, finished_at, duration_seconds")
      .eq("user_id", user.id)
      .not("finished_at", "is", null)
      .order("started_at", { ascending: false })
      .range(pageNum * PAGE_SIZE, (pageNum + 1) * PAGE_SIZE - 1);

    const list = (rows ?? []) as WorkoutRow[];

    if (list.length > 0) {
      // Загружаем упражнения для этих тренировок
      const ids = list.map(w => w.id);
      const { data: weRows } = await supabase
        .from("workout_exercises")
        .select("workout_id, exercises(name), workout_sets(id)")
        .in("workout_id", ids);

      const exMap: ExerciseRow[] = (weRows ?? []).map((we: any) => ({
        workout_id:    we.workout_id,
        exercise_name: we.exercises?.name ?? (lang === "ru" ? "Упражнение" : "Exercise"),
        sets_count:    we.workout_sets?.length ?? 0,
      }));

      setExercises(prev => reset ? exMap : [...prev, ...exMap]);
    }

    setWorkouts(prev => reset ? list : [...prev, ...list]);
    setHasMore(list.length === PAGE_SIZE);
    setPage(pageNum + 1);
    if (reset) setLoading(false); else setLoadingMore(false);
  }, [lang]);

  useFocusEffect(useCallback(() => {
    load(0, true);
  }, [load]));

  function toggleExpand(id: string) {
    setExpanded(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  }

  function confirmDelete(id: string) {
    Alert.alert(
      lang === "ru" ? "Удалить тренировку?" : "Delete workout?",
      lang === "ru" ? "Это действие нельзя отменить" : "This cannot be undone",
      [
        { text: lang === "ru" ? "Отмена" : "Cancel", style: "cancel" },
        {
          text: lang === "ru" ? "Удалить" : "Delete",
          style: "destructive",
          onPress: () => deleteWorkout(id),
        },
      ],
    );
  }

  async function deleteWorkout(id: string) {
    try {
      // Удаляем дочерние записи вручную (на случай если каскад не настроен в БД)
      const { data: weRows } = await supabase
        .from("workout_exercises")
        .select("id")
        .eq("workout_id", id);

      if (weRows?.length) {
        const weIds = weRows.map((r: any) => r.id);
        await supabase.from("workout_sets").delete().in("workout_exercise_id", weIds);
        await supabase.from("workout_exercises").delete().eq("workout_id", id);
      }

      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Unauthorized");
      const { error } = await supabase.from("workouts").delete().eq("id", id).eq("user_id", user.id);
      if (error) throw error;

      setWorkouts(prev => prev.filter(w => w.id !== id));
      setExercises(prev => prev.filter(e => e.workout_id !== id));
      setExpanded(prev => { const next = new Set(prev); next.delete(id); return next; });
    } catch (e: any) {
      Alert.alert(lang === "ru" ? "Ошибка" : "Error", e.message);
    }
  }

  const groups = groupByDate(workouts, lang);

  return (
    <View style={{ flex: 1, backgroundColor: S.bg }}>
      <Stack.Screen options={{ headerShown: false }} />

      {/* Шапка */}
      <View style={{ flexDirection: "row", alignItems: "center", paddingHorizontal: 16, paddingTop: 60, paddingBottom: 20 }}>
        <TouchableOpacity onPress={() => router.back()} hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }} style={{ marginRight: 16 }}>
          <Text style={{ color: S.text, fontSize: 22 }}>←</Text>
        </TouchableOpacity>
        <Text style={{ color: S.text, fontSize: 22, fontWeight: "800", letterSpacing: -0.5 }}>{lang === "ru" ? "История" : "History"}</Text>
      </View>

      {loading ? (
        <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
          <ActivityIndicator color={S.accent} />
        </View>
      ) : workouts.length === 0 ? (
        <View style={{ flex: 1, alignItems: "center", justifyContent: "center", paddingHorizontal: 40 }}>
          <Barbell size={52} color={S.muted} weight="light" style={{ marginBottom: 16 }} />
          <Text style={{ color: S.text, fontSize: 18, fontWeight: "700", textAlign: "center" }}>{lang === "ru" ? "Нет завершённых тренировок" : "No completed workouts"}</Text>
          <Text style={{ color: S.muted, fontSize: 14, textAlign: "center", marginTop: 8, lineHeight: 20 }}>
            {lang === "ru" ? "После первой тренировки она появится здесь" : "After your first workout it will appear here"}
          </Text>
        </View>
      ) : (
        <ScrollView contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 48, gap: 24 }}>
          {groups.map(({ dateLabel, items }) => (
            <View key={dateLabel}>
              {/* Заголовок группы */}
              <Text style={{ color: S.muted, fontSize: 12, fontWeight: "700", letterSpacing: 1, textTransform: "uppercase", marginBottom: 8 }}>
                {dateLabel}
              </Text>

              <View style={{ gap: 8 }}>
                {items.map(w => {
                  const isOpen  = expanded.has(w.id);
                  const exRows  = exercises.filter(e => e.workout_id === w.id);
                  const exCount = exRows.length;

                  return (
                    <TouchableOpacity
                      key={w.id}
                      activeOpacity={0.85}
                      onPress={() => toggleExpand(w.id)}
                      style={{
                        backgroundColor: S.card,
                        borderRadius: 20,
                        borderWidth: 1,
                        borderColor: isOpen ? S.accent + "44" : S.border,
                        overflow: "hidden",
                      }}
                    >
                      {/* Основная строка */}
                      <View style={{ padding: 16, flexDirection: "row", alignItems: "center", gap: 14 }}>
                        <View style={{ width: 44, height: 44, borderRadius: 16, backgroundColor: S.accent + "18", alignItems: "center", justifyContent: "center" }}>
                          <Barbell size={22} color={S.accent} weight="light" />
                        </View>

                        <View style={{ flex: 1 }}>
                          <Text style={{ color: S.text, fontWeight: "700", fontSize: 15 }} numberOfLines={1}>
                            {displayWorkoutTitle(w.title, w.started_at, lang === "ru")}
                          </Text>
                          <Text style={{ color: S.muted, fontSize: 12, marginTop: 2 }}>
                            {fmtTime(w.started_at)} · {exCount > 0 ? `${exCount} ${lang === "ru" ? "упр." : "ex."}` : "—"}
                          </Text>
                        </View>

                        <View style={{ alignItems: "flex-end" }}>
                          <Text style={{ color: S.accent, fontWeight: "700", fontSize: 15, fontVariant: ["tabular-nums"] }}>
                            {fmtDuration(w.duration_seconds, lang)}
                          </Text>
                          <Text style={{ color: S.muted, fontSize: 14, marginTop: 4 }}>
                            {isOpen ? "▲" : "▼"}
                          </Text>
                        </View>
                      </View>

                      {/* Детали (упражнения) + кнопка удаления */}
                      {isOpen && (
                        <View style={{ borderTopWidth: 1, borderColor: S.border }}>
                          {exCount > 0 && (
                            <View style={{ paddingHorizontal: 16, paddingTop: 12, paddingBottom: 8, gap: 6 }}>
                              {exRows.map((ex, i) => (
                                <View key={i} style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
                                  <Text style={{ color: S.textSub, fontSize: 14 }}>
                                    {lang === "ru" ? ex.exercise_name : (getExerciseByName(ex.exercise_name)?.nameEn ?? ex.exercise_name)}
                                  </Text>
                                  <Text style={{ color: S.muted, fontSize: 13 }}>
                                    {ex.sets_count > 0 ? `${ex.sets_count} ${lang === "ru" ? "подх." : "sets"}` : ""}
                                  </Text>
                                </View>
                              ))}
                            </View>
                          )}
                          <TouchableOpacity
                            onPress={() => confirmDelete(w.id)}
                            style={{
                              flexDirection: "row", alignItems: "center", justifyContent: "center",
                              gap: 6, paddingVertical: 12, marginHorizontal: 16, marginBottom: 12,
                              borderRadius: 12, borderWidth: 1,
                              borderColor: S.red + "44", backgroundColor: S.red + "10",
                            }}
                          >
                            <Trash size={15} color={S.red} weight="bold" />
                            <Text style={{ color: S.red, fontSize: 13, fontWeight: "600" }}>
                              {lang === "ru" ? "Удалить тренировку" : "Delete workout"}
                            </Text>
                          </TouchableOpacity>
                        </View>
                      )}
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>
          ))}

          {/* Подгрузить ещё */}
          {hasMore && (
            <TouchableOpacity
              onPress={() => load(page, false)}
              disabled={loadingMore}
              style={{ alignItems: "center", paddingVertical: 16 }}
            >
              {loadingMore
                ? <ActivityIndicator color={S.accent} />
                : <Text style={{ color: S.accent, fontWeight: "600", fontSize: 14 }}>{lang === "ru" ? "Показать ещё" : "Load more"}</Text>
              }
            </TouchableOpacity>
          )}
        </ScrollView>
      )}
    </View>
  );
}
