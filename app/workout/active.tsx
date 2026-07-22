import { useState, useEffect } from "react";
import {
  View, Text, TouchableOpacity, ScrollView, TextInput,
  SafeAreaView, ActivityIndicator, Modal,
  KeyboardAvoidingView, Platform, Linking,
} from "react-native";
import { Alert } from "../../components/ForgeAlert";
import { router, useLocalSearchParams } from "expo-router";
import * as Haptics from "expo-haptics";
import { useMutation, useQueryClient, onlineManager } from "@tanstack/react-query";
import { v4 as uuidv4 } from "uuid";
import { supabase } from "../../lib/supabase";
import { track } from "../../lib/track";
import { logger } from "../../lib/logger";
import { useSettings } from "../../lib/settings-context";
import { useExerciseMap, type FinishWorkoutVars } from "../../hooks/use-workouts";
import {
  getExerciseByName, getExercisesByGroup, getVideoSearchUrl,
  MUSCLE_GROUP_CONFIG, MUSCLE_GROUP_EN, type ExerciseInfo,
} from "../../lib/exercise-data";
import { epley, calcStreak } from "../../lib/achievements";
import { Confetti } from "../../components/Confetti";
import {
  Trophy, Barbell, Lightning, Heartbeat,
  Heart, ArrowsOut, ArrowsOutSimple, Flame, PersonSimpleRun, SunHorizon, Leaf, X, Play,
} from "phosphor-react-native";

// ─── Types ────────────────────────────────────────────────────────────────────
type SetTag = "normal" | "warmup" | "failure" | "dropset";
const TAG_CYCLE: SetTag[] = ["normal", "warmup", "failure", "dropset"];
const TAG_LABEL: Record<SetTag, string> = { normal: "–", warmup: "W", failure: "F", dropset: "D" };

interface SetEntry {
  weight: string;
  reps:   string;
  done:   boolean;
  tag:    SetTag;
}

interface PrevSet {
  weight: number | null;
  reps:   number | null;
}

interface ActiveExercise {
  name:        string;
  muscleGroup: string;
  sets:        SetEntry[];
  prevSets:    PrevSet[];
}

// ─── Helpers ──────────────────────────────────────────────────────────────────
function fmtTime(sec: number) {
  return `${String(Math.floor(sec / 60)).padStart(2, "0")}:${String(sec % 60).padStart(2, "0")}`;
}

function makeSet(): SetEntry {
  return { weight: "", reps: "", done: false, tag: "normal" };
}

async function fetchPrevSets(exerciseName: string): Promise<PrevSet[]> {
  try {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return [];

    const { data: exRow } = await supabase
      .from("exercises").select("id").eq("name", exerciseName).maybeSingle() as
      { data: { id: string } | null; error: unknown };
    if (!exRow) return [];

    const { data: wks } = await supabase
      .from("workouts").select("id").eq("user_id", user.id)
      .order("started_at", { ascending: false }).limit(10) as
      { data: { id: string }[] | null; error: unknown };
    if (!wks?.length) return [];

    const { data: weRows } = await supabase
      .from("workout_exercises").select("id")
      .eq("exercise_id", exRow.id)
      .in("workout_id", wks.map((w) => w.id))
      .limit(1) as { data: { id: string }[] | null; error: unknown };
    if (!weRows?.length) return [];

    const { data: sets } = await supabase
      .from("workout_sets").select("weight_kg, reps, set_number")
      .eq("workout_exercise_id", weRows[0].id)
      .order("set_number") as
      { data: { weight_kg: number | null; reps: number | null }[] | null; error: unknown };

    return (sets ?? []).map((s) => ({ weight: s.weight_kg, reps: s.reps }));
  } catch (err) {
    logger.warn("workout/active", "fetchPrevSets failed", { error: String(err) });
    return [];
  }
}

const GROUPS = Object.keys(MUSCLE_GROUP_CONFIG);

function GroupIcon({ group, color, size = 28 }: { group: string; color: string; size?: number }) {
  const p = { size, color, weight: "light" as const };
  switch (group) {
    case "Грудь":    return <Heart          {...p} />;
    case "Спина":    return <ArrowsOut      {...p} />;
    case "Ноги":     return <PersonSimpleRun {...p} />;
    case "Плечи":    return <ArrowsOutSimple {...p} />;
    case "Руки":     return <Barbell        {...p} />;
    case "Пресс":    return <Lightning      {...p} weight="fill" />;
    case "Ягодицы":  return <Flame          {...p} weight="fill" />;
    case "Кардио":   return <Heartbeat      {...p} />;
    case "Разминка": return <SunHorizon     {...p} />;
    case "Заминка":  return <Leaf           {...p} />;
    default:         return <Barbell        {...p} />;
  }
}

// ─── Main component ───────────────────────────────────────────────────────────
export default function ActiveWorkoutScreen() {
  const { colors: S, lang } = useSettings();
  const ru = lang === "ru";
  const queryClient    = useQueryClient();
  const { data: exerciseMap = {} } = useExerciseMap();

  const { addExercise: addParam, planId, programProgressId, programDay, templateId } = useLocalSearchParams<{
    addExercise?: string;
    planId?: string;
    programProgressId?: string;
    programDay?: string;
    templateId?: string;
  }>();

  const [exercises,        setExercises]        = useState<ActiveExercise[]>([]);
  const [planLoading,      setPlanLoading]      = useState(false);
  const [saving,           setSaving]           = useState(false);
  const [cancelConfirm,    setCancelConfirm]    = useState(false);
  const [pickerVisible,    setPickerVisible]    = useState(false);
  const [selectedGroup,    setSelectedGroup]    = useState<string | null>(null);
  // swapTarget: index of exercise being replaced; null = add mode
  const [swapTarget,       setSwapTarget]       = useState<number | null>(null);
  const [elapsed,          setElapsed]          = useState(0);
  const [tmplModalVisible, setTmplModalVisible] = useState(false);
  const [tmplTitle,        setTmplTitle]        = useState("");
  const [workoutNote,      setWorkoutNote]      = useState("");
  const [noteExpanded,     setNoteExpanded]     = useState(false);
  const [restTimer,      setRestTimer]      = useState({ active: false, remaining: 90, total: 90 });
  const [restDuration,   setRestDuration]   = useState(90);
  const [prModal,        setPrModal]        = useState<{ count: number; exercises: string[] } | null>(null);
  const [startTime]                         = useState(Date.now());

  // ─── Мутация сохранения тренировки (офлайн-безопасная) ────────────────────
  // Все ID генерируются на клиенте → 3 батч-запроса вместо 2N+1 последовательных
  const saveWorkoutMutation = useMutation({
    mutationKey: ["finish_workout"],
    mutationFn: async (vars: FinishWorkoutVars) => {
      const { error } = await supabase.rpc("finish_workout", {
        p_workout: vars.workout,
        p_workout_exercises: vars.workout_exercises,
        p_workout_sets: vars.workout_sets,
      });
      if (error) throw error;
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["workouts"] });
    },
  });

  // Elapsed timer
  useEffect(() => {
    const t = setInterval(() => setElapsed((p) => p + 1), 1000);
    return () => clearInterval(t);
  }, []);

  // Rest timer countdown
  useEffect(() => {
    if (!restTimer.active || restTimer.remaining <= 0) return;
    const t = setTimeout(() => {
      setRestTimer((prev) => {
        if (prev.remaining <= 1) {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          return { ...prev, active: false, remaining: 0 };
        }
        return { ...prev, remaining: prev.remaining - 1 };
      });
    }, 1000);
    return () => clearTimeout(t);
  }, [restTimer.active, restTimer.remaining]);

  // Load plan from DB when planId is provided
  useEffect(() => {
    if (!planId) return;
    (async () => {
      setPlanLoading(true);
      try {
        const { data: { user: u } } = await supabase.auth.getUser();
        const { data: plan } = await supabase.from("planned_workouts")
          .select("exercises, title")
          .eq("id", planId)
          .eq("user_id", u?.id ?? "")
          .single();

        if (!plan?.exercises?.length) return;

        // Fetch all prevSets in parallel
        const prevSetsArr = await Promise.all(
          plan.exercises.map((ex: any) => fetchPrevSets(ex.name))
        );

        const loaded: ActiveExercise[] = plan.exercises.map((ex: any, i: number) => ({
          name:        ex.name,
          muscleGroup: ex.muscleGroup ?? "",
          sets:        Array.from({ length: ex.defaultSets ?? 3 }, makeSet),
          prevSets:    prevSetsArr[i],
        }));

        setExercises(loaded);
      } catch (err) {
        logger.warn("workout/active", "load planned workout failed", { planId, error: String(err) });
      }
      setPlanLoading(false);
    })();
  }, [planId]);

  // Load from template
  useEffect(() => {
    if (!templateId) return;
    (async () => {
      setPlanLoading(true);
      try {
        const { data: { user: u } } = await supabase.auth.getUser();
        const { data: tmpl } = await supabase.from("workout_templates")
          .select("exercises, title")
          .eq("id", templateId)
          .eq("user_id", u?.id ?? "")
          .single();
        if (!tmpl?.exercises?.length) return;
        const prevSetsArr = await Promise.all(
          tmpl.exercises.map((ex: any) => fetchPrevSets(ex.name))
        );
        setExercises(tmpl.exercises.map((ex: any, i: number) => ({
          name:        ex.name,
          muscleGroup: ex.muscleGroup ?? "",
          sets:        Array.from({ length: ex.defaultSets ?? 3 }, makeSet),
          prevSets:    prevSetsArr[i],
        })));
      } catch (err) {
        logger.warn("workout/active", "load workout template failed", { templateId, error: String(err) });
      }
      setPlanLoading(false);
    })();
  }, [templateId]);

  // Handle single exercise added via params (from exercise-detail screen)
  useEffect(() => {
    if (addParam) addNewExercise(addParam);
  }, [addParam]);

  // ─── Add exercise ──────────────────────────────────────────────────────────
  async function addNewExercise(name: string) {
    const info = getExerciseByName(name);
    if (!info) return;
    setPickerVisible(false);
    setSelectedGroup(null);
    setSwapTarget(null);

    const prevSets = await fetchPrevSets(name);
    setExercises((prev) => {
      if (prev.find((e) => e.name === name)) return prev;
      return [
        ...prev,
        {
          name,
          muscleGroup: info.muscleGroup,
          sets: Array.from({ length: info.defaultSets }, makeSet),
          prevSets,
        },
      ];
    });
  }

  // ─── Swap exercise (Fitbod: one tap) ──────────────────────────────────────
  async function swapExercise(targetIdx: number, newName: string) {
    const info = getExerciseByName(newName);
    if (!info) return;
    setPickerVisible(false);
    setSelectedGroup(null);
    setSwapTarget(null);

    const prevSets = await fetchPrevSets(newName);
    setExercises((prev) => prev.map((ex, i) => {
      if (i !== targetIdx) return ex;
      // Keep same set count, reset values
      return {
        name:        newName,
        muscleGroup: info.muscleGroup,
        sets:        Array.from({ length: ex.sets.length }, makeSet),
        prevSets,
      };
    }));
  }

  // ─── Picker open helpers ───────────────────────────────────────────────────
  function openAddPicker() {
    setSwapTarget(null);
    setSelectedGroup(null);
    setPickerVisible(true);
  }

  function openSwapPicker(exIdx: number) {
    setSwapTarget(exIdx);
    // Jump directly to the muscle group of the exercise being swapped
    setSelectedGroup(exercises[exIdx].muscleGroup || null);
    setPickerVisible(true);
  }

  // ─── Set mutations ─────────────────────────────────────────────────────────
  function updateSet(exIdx: number, si: number, field: "weight" | "reps", value: string) {
    setExercises((prev) => prev.map((ex, i) =>
      i !== exIdx ? ex : {
        ...ex,
        sets: ex.sets.map((s, j) => j !== si ? s : { ...s, [field]: value }),
      }
    ));
  }

  function cycleTag(exIdx: number, si: number) {
    setExercises((prev) => prev.map((ex, i) =>
      i !== exIdx ? ex : {
        ...ex,
        sets: ex.sets.map((s, j) => {
          if (j !== si) return s;
          const next = TAG_CYCLE[(TAG_CYCLE.indexOf(s.tag) + 1) % TAG_CYCLE.length];
          return { ...s, tag: next };
        }),
      }
    ));
  }

  function toggleDone(exIdx: number, si: number) {
    const set = exercises[exIdx]?.sets[si];
    if (!set) return;
    const newDone = !set.done;
    setExercises((prev) => prev.map((ex, i) =>
      i !== exIdx ? ex : {
        ...ex,
        sets: ex.sets.map((s, j) => j !== si ? s : { ...s, done: newDone }),
      }
    ));
    if (newDone) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      setRestTimer({ active: true, remaining: restDuration, total: restDuration });
    }
  }

  function addSet(exIdx: number) {
    setExercises((prev) => prev.map((ex, i) =>
      i !== exIdx ? ex : { ...ex, sets: [...ex.sets, makeSet()] }
    ));
  }

  function removeExercise(exIdx: number) {
    setExercises((prev) => prev.filter((_, i) => i !== exIdx));
  }

  // ─── Mark program day complete ─────────────────────────────────────────────
  async function markDayComplete() {
    if (!programProgressId || !programDay) return;
    const dayNum = parseInt(programDay);
    if (isNaN(dayNum)) return;
    try {
      const { data: { user: u } } = await supabase.auth.getUser();
      if (!u) return;
      const { data: prog } = await supabase
        .from("user_program_progress")
        .select("days_completed")
        .eq("id", programProgressId)
        .eq("user_id", u.id)
        .single();
      if (!prog) return;
      const current: number[] = prog.days_completed ?? [];
      if (current.includes(dayNum)) return;
      await supabase.from("user_program_progress").update({
        days_completed:   [...current, dayNum],
        last_activity_at: new Date().toISOString(),
      }).eq("id", programProgressId).eq("user_id", u.id);
    } catch (err) {
      logger.warn("workout/active", "markDayComplete failed", { error: String(err) });
    }
  }

  // ─── Unlock achievement (fire-and-forget) ─────────────────────────────────
  async function unlockAchievement(userId: string, key: string) {
    try {
      await supabase.from("user_achievements").insert({ user_id: userId, key });
    } catch (err) {
      logger.warn("workout/active", "unlockAchievement failed", { key, error: String(err) });
    }
  }

  // ─── Check & save PRs, return new PR exercises ────────────────────────────
  async function checkAndSavePRs(userId: string): Promise<{ count: number; exercises: string[] }> {
    const prNames: string[] = [];
    const seen = new Set<string>();
    for (const ex of exercises) {
      for (const s of ex.sets) {
        if (!s.done || !s.weight || !s.reps) continue;
        const w = parseFloat(s.weight);
        const r = parseInt(s.reps);
        if (!w || !r) continue;
        const newOneRM = epley(w, r);

        const { data: cur } = await supabase
          .from("personal_records")
          .select("one_rm")
          .eq("user_id", userId)
          .eq("exercise_name", ex.name)
          .order("one_rm", { ascending: false })
          .limit(1)
          .maybeSingle();

        const curOneRM = cur?.one_rm ?? 0;
        if (newOneRM > curOneRM) {
          await supabase.from("personal_records").insert({
            user_id: userId, exercise_name: ex.name,
            weight_kg: w, reps: r, one_rm: newOneRM,
          });
          if (!seen.has(ex.name)) { seen.add(ex.name); prNames.push(ex.name); }
        }
      }
    }
    return { count: prNames.length, exercises: prNames };
  }

  // ─── Save as template ──────────────────────────────────────────────────────
  async function saveTemplate(userId: string, title: string) {
    const templateExercises = exercises.map(ex => ({
      name:        ex.name,
      muscleGroup: ex.muscleGroup,
      defaultSets: ex.sets.length,
    }));
    await supabase.from("workout_templates").insert({
      user_id: userId, title, exercises: templateExercises,
    });
    await unlockAchievement(userId, "template_creator");
  }

  // ─── Finish ────────────────────────────────────────────────────────────────
  async function finishWorkout() {
    if (exercises.length === 0) {
      Alert.alert(ru ? "Упс" : "Oops", ru ? "Добавь хотя бы одно упражнение" : "Add at least one exercise");
      return;
    }

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { Alert.alert(ru ? "Ошибка" : "Error", "Не авторизован"); return; }

    const locale     = ru ? "ru-RU" : "en-US";
    const title      = `${ru ? "Тренировка" : "Workout"} ${new Date().toLocaleDateString(locale, { day: "numeric", month: "long" })}`;
    const finishedAt = new Date().toISOString();
    const workoutId  = uuidv4();

    // Строим все три payload'а с клиентскими UUID — FKзависимости разрешены заранее
    const workout_exercises: FinishWorkoutVars["workout_exercises"] = [];
    const workout_sets:      FinishWorkoutVars["workout_sets"]      = [];

    for (let i = 0; i < exercises.length; i++) {
      const ex         = exercises[i];
      const exerciseId = exerciseMap[ex.name];
      if (!exerciseId) continue; // упражнение не найдено в кэше — пропускаем

      const weId = uuidv4();
      workout_exercises.push({ id: weId, workout_id: workoutId, exercise_id: exerciseId, order_index: i });

      ex.sets
        .filter(s => s.done || s.reps)
        .forEach((s, j) => {
          workout_sets.push({
            id:                  uuidv4(),
            workout_exercise_id: weId,
            set_number:          j + 1,
            weight_kg:           s.weight ? parseFloat(s.weight) : null,
            reps:                s.reps   ? parseInt(s.reps)     : null,
            completed:           s.done,
            tag:                 s.tag,
          });
        });
    }

    const vars: FinishWorkoutVars = {
      workout: {
        id:               workoutId,
        user_id:          user.id,
        title,
        started_at:       new Date(startTime).toISOString(),
        finished_at:      finishedAt,
        duration_seconds: elapsed,
        notes:            workoutNote.trim() || null,
      },
      workout_exercises,
      workout_sets,
    };

    setSaving(true);

    // Офлайн: мутация встаёт в очередь, пользователь не ждёт
    if (!onlineManager.isOnline()) {
      saveWorkoutMutation.mutate(vars);
      setSaving(false);
      track("workout_done", { duration_seconds: elapsed, exercises_count: exercises.length });
      Alert.alert(
        ru ? "Сохранено ✓" : "Saved ✓",
        ru ? "Нет сети. Тренировка синхронизируется при подключении." : "No network. Workout will sync when connected.",
        [{ text: "OK", onPress: () => router.replace("/(tabs)/workout") }],
      );
      return;
    }

    // Онлайн: сохраняем и запускаем пост-обработку (PR, достижения)
    saveWorkoutMutation.mutate(vars, {
      onSuccess: async () => {
        setSaving(false);
        try {
          const { count: newPRs, exercises: prExercises } = await checkAndSavePRs(user.id);

          await unlockAchievement(user.id, "first_workout");
          const { count: totalWorkouts } = await supabase
            .from("workouts").select("id", { count: "exact", head: true })
            .eq("user_id", user.id).not("finished_at", "is", null);
          if ((totalWorkouts ?? 0) >= 10) await unlockAchievement(user.id, "ten_workouts");
          if ((totalWorkouts ?? 0) >= 50) await unlockAchievement(user.id, "fifty_workouts");
          if (newPRs > 0) await unlockAchievement(user.id, "first_pr");
          if (new Date(startTime).getHours() < 8) await unlockAchievement(user.id, "early_bird");

          const { data: recentWorkouts } = await supabase
            .from("workouts").select("started_at")
            .eq("user_id", user.id).not("finished_at", "is", null)
            .order("started_at", { ascending: false }).limit(90);
          const streak = calcStreak((recentWorkouts ?? []).map((w: any) => w.started_at));
          if (streak >= 7) await unlockAchievement(user.id, "week_streak");

          await markDayComplete();
          track("workout_done", { duration_seconds: elapsed, exercises_count: exercises.length });

          setTmplTitle(title);

          if (newPRs > 0) {
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
            setPrModal({ count: newPRs, exercises: prExercises });
          } else {
            Alert.alert(
              ru ? "Готово! 💪" : "Done! 💪",
              ru ? `Тренировка сохранена. Время: ${fmtTime(elapsed)}` : `Workout saved. Time: ${fmtTime(elapsed)}`,
              [
                { text: ru ? "Сохранить шаблон 📋" : "Save template 📋", onPress: () => setTmplModalVisible(true) },
                { text: "OK", onPress: () => router.replace("/(tabs)/workout") },
              ],
            );
          }
        } catch (err) {
          // Пост-обработка не критична — тренировка уже сохранена
          logger.warn("workout/active", "post-save processing failed", { error: String(err) });
          router.replace("/(tabs)/workout");
        }
      },
      onError: (err: any) => {
        setSaving(false);
        logger.error("workout/active", "finish_workout mutation failed", err);
        Alert.alert(ru ? "Ошибка" : "Error", err?.message ?? String(err));
      },
    });
  }

  // ─── Tag colour helpers ────────────────────────────────────────────────────
  const tagBgColor     = (tag: SetTag) => tag === "normal" ? "transparent" : (tag === "warmup" ? S.orange : tag === "failure" ? S.red : S.blue) + "22";
  const tagBorderColor = (tag: SetTag) => tag === "normal" ? S.border : (tag === "warmup" ? S.orange : tag === "failure" ? S.red : S.blue);
  const tagTextColor   = (tag: SetTag) => tag === "normal" ? S.muted   : (tag === "warmup" ? S.orange : tag === "failure" ? S.red : S.blue);

  // Exercises excluded from swap (already in workout)
  const addedNames = new Set(exercises.map((e) => e.name));

  // ─── Picker content ────────────────────────────────────────────────────────
  // In swap mode we skip the group-selection step and go straight to the list
  const isSwapMode = swapTarget !== null;
  const swapGroup  = isSwapMode && swapTarget !== null ? exercises[swapTarget]?.muscleGroup : null;

  const pickerGroupToShow = isSwapMode ? (swapGroup ?? selectedGroup) : selectedGroup;

  function handlePickerExerciseTap(ex: ExerciseInfo) {
    if (isSwapMode && swapTarget !== null) {
      swapExercise(swapTarget, ex.name);
    } else {
      addNewExercise(ex.name);
    }
  }

  // ─── Render ────────────────────────────────────────────────────────────────
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: S.bg }}>

      {/* Save template modal (cross-platform, replaces Alert.prompt) */}
      <Modal visible={tmplModalVisible} transparent animationType="fade">
        <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={{ flex: 1 }}>
          <View style={{ flex: 1, backgroundColor: "#00000088", justifyContent: "center", paddingHorizontal: 24 }}>
            <View style={{ backgroundColor: S.card, borderRadius: 20, padding: 24, gap: 16 }}>
              <Text style={{ color: S.text, fontWeight: "800", fontSize: 18 }}>
                {ru ? "Название шаблона" : "Template name"}
              </Text>
              <TextInput
                style={{ backgroundColor: S.card2, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12, color: S.text, fontSize: 15, borderWidth: 1, borderColor: S.border }}
                value={tmplTitle}
                onChangeText={setTmplTitle}
                placeholder={ru ? "Моя тренировка" : "My workout"}
                placeholderTextColor={S.muted}
                autoFocus
              />
              <View style={{ flexDirection: "row", gap: 10 }}>
                <TouchableOpacity
                  style={{ flex: 1, backgroundColor: S.card2, borderRadius: 12, paddingVertical: 13, alignItems: "center" }}
                  onPress={() => { setTmplModalVisible(false); router.replace("/(tabs)/workout"); }}
                >
                  <Text style={{ color: S.muted, fontWeight: "600" }}>{ru ? "Пропустить" : "Skip"}</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={{ flex: 1, backgroundColor: "#C7A86C", borderRadius: 12, paddingVertical: 13, alignItems: "center" }}
                  onPress={async () => {
                    const name = tmplTitle.trim();
                    if (name) {
                      const { data: { user } } = await supabase.auth.getUser();
                      if (user) await saveTemplate(user.id, name);
                    }
                    setTmplModalVisible(false);
                    router.replace("/(tabs)/workout");
                  }}
                >
                  <Text style={{ color: "#0D3A35", fontWeight: "800" }}>{ru ? "Сохранить" : "Save"}</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Header */}
      <View style={{
        flexDirection: "row", alignItems: "center",
        paddingHorizontal: 16, paddingVertical: 14,
        borderBottomWidth: 1, borderColor: S.border,
      }}>
        <TouchableOpacity onPress={() => setCancelConfirm(true)} style={{ minWidth: 64 }}>
          <Text style={{ color: S.red, fontSize: 15 }}>{ru ? "Отмена" : "Cancel"}</Text>
        </TouchableOpacity>

        <View style={{ flex: 1, alignItems: "center" }}>
          <Text style={{ color: S.text, fontSize: 14, fontWeight: "700" }}>{ru ? "Тренировка" : "Workout"}</Text>
          <Text style={{ color: S.accent, fontSize: 22, fontWeight: "900", fontVariant: ["tabular-nums"] }}>
            {fmtTime(elapsed)}
          </Text>
        </View>

        <TouchableOpacity onPress={finishWorkout} disabled={saving} style={{ minWidth: 64, alignItems: "flex-end" }}>
          {saving
            ? <ActivityIndicator color={S.accent} />
            : <Text style={{ color: S.accent, fontSize: 15, fontWeight: "700" }}>{ru ? "Готово" : "Done"}</Text>
          }
        </TouchableOpacity>
      </View>

      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>

        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{ paddingTop: 16, paddingBottom: 24 }}
          keyboardShouldPersistTaps="handled"
        >
          {/* Plan loading skeleton */}
          {planLoading && (
            <View style={{ paddingHorizontal: 16, gap: 14 }}>
              {[1, 2, 3].map((i) => (
                <View key={i} style={{ backgroundColor: S.card, borderRadius: 20, borderWidth: 1, borderColor: S.border, height: 180 }}>
                  <View style={{ padding: 16, borderBottomWidth: 1, borderColor: S.border }}>
                    <View style={{ width: "55%", height: 16, borderRadius: 8, backgroundColor: S.card2 }} />
                    <View style={{ width: "25%", height: 12, borderRadius: 6, backgroundColor: S.card2, marginTop: 8 }} />
                  </View>
                  <View style={{ padding: 16, gap: 10 }}>
                    {[1, 2, 3].map((j) => (
                      <View key={j} style={{ flexDirection: "row", gap: 8 }}>
                        <View style={{ width: 22, height: 40, borderRadius: 8, backgroundColor: S.card2 }} />
                        <View style={{ flex: 1, height: 40, borderRadius: 12, backgroundColor: S.card2 }} />
                        <View style={{ flex: 1, height: 40, borderRadius: 12, backgroundColor: S.card2 }} />
                        <View style={{ width: 50, height: 40, borderRadius: 12, backgroundColor: S.card2 }} />
                      </View>
                    ))}
                  </View>
                </View>
              ))}
            </View>
          )}

          {/* Empty state (no plan and no exercises added yet) */}
          {!planLoading && exercises.length === 0 && (
            <View style={{ alignItems: "center", marginTop: 64, paddingHorizontal: 32 }}>
              <View style={{ width: 80, height: 80, borderRadius: 40, backgroundColor: S.accent + "18", alignItems: "center", justifyContent: "center", marginBottom: 16 }}>
                <Barbell size={38} color={S.accent} weight="light" />
              </View>
              <Text style={{ color: S.text, fontSize: 18, fontWeight: "700", textAlign: "center" }}>
                {ru ? "Добавь упражнение" : "Add an exercise"}
              </Text>
              <Text style={{ color: S.muted, fontSize: 14, textAlign: "center", marginTop: 8, lineHeight: 20 }}>
                {ru ? "Нажми «+ Упражнение» ниже чтобы начать" : "Tap «+ Exercise» below to start"}
              </Text>
            </View>
          )}

          {/* Exercise cards */}
          {!planLoading && exercises.map((ex, exIdx) => (
            <View
              key={ex.name + exIdx}
              style={{
                marginHorizontal: 16, marginBottom: 14,
                backgroundColor: S.card, borderRadius: 20,
                borderWidth: 1, borderColor: S.border,
              }}
            >
              {/* Card header */}
              <View style={{
                flexDirection: "row", alignItems: "center",
                padding: 16, borderBottomWidth: 1, borderColor: S.border,
              }}>
                <View style={{ flex: 1 }}>
                  <Text style={{ color: S.text, fontSize: 16, fontWeight: "700" }}>
                    {ru ? ex.name : (getExerciseByName(ex.name)?.nameEn ?? ex.name)}
                  </Text>
                  <Text style={{ color: S.muted, fontSize: 12, marginTop: 2 }}>
                    {ex.sets.filter((s) => s.done).length}/{ex.sets.length} {ru ? "подходов" : "sets"}
                    {ex.muscleGroup ? ` · ${ru ? ex.muscleGroup : (MUSCLE_GROUP_EN[ex.muscleGroup] ?? ex.muscleGroup)}` : ""}
                  </Text>
                </View>
                {/* Video button */}
                {(() => {
                  const info = getExerciseByName(ex.name);
                  if (!info) return null;
                  return (
                    <TouchableOpacity
                      onPress={() => Linking.openURL(getVideoSearchUrl(info.videoQuery))}
                      style={{
                        width: 36, height: 36, borderRadius: 8,
                        backgroundColor: S.card2, borderWidth: 1, borderColor: S.border,
                        alignItems: "center", justifyContent: "center", marginRight: 6,
                      }}
                    >
                      <Play size={16} color={S.accent} weight="fill" />
                    </TouchableOpacity>
                  );
                })()}
                {/* Swap button (Fitbod-style) */}
                <TouchableOpacity
                  onPress={() => openSwapPicker(exIdx)}
                  style={{
                    width: 36, height: 36, borderRadius: 8,
                    backgroundColor: S.card2, borderWidth: 1, borderColor: S.border,
                    alignItems: "center", justifyContent: "center", marginRight: 6,
                  }}
                >
                  <Text style={{ fontSize: 16 }}>⇄</Text>
                </TouchableOpacity>
                {/* Remove button */}
                <TouchableOpacity
                  onPress={() => removeExercise(exIdx)}
                  style={{ padding: 8 }}
                >
                  <Text style={{ color: S.muted, fontSize: 18 }}>✕</Text>
                </TouchableOpacity>
              </View>

              {/* Column labels */}
              <View style={{
                flexDirection: "row", alignItems: "center",
                paddingHorizontal: 14, paddingTop: 10, paddingBottom: 4,
              }}>
                <View style={{ width: 22, marginRight: 6 }} />
                <View style={{ width: 32, marginRight: 8 }} />
                <Text style={{ flex: 1, textAlign: "center", color: S.muted, fontSize: 11, fontWeight: "700", letterSpacing: 0.5 }}>{ru ? "КГ" : "KG"}</Text>
                <Text style={{ flex: 1, textAlign: "center", color: S.muted, fontSize: 11, fontWeight: "700", letterSpacing: 0.5 }}>{ru ? "ПОВТ" : "REPS"}</Text>
                <View style={{ width: 50 }} />
              </View>

              {/* Set rows */}
              {ex.sets.map((set, si) => {
                const prev = ex.prevSets[si];
                return (
                  <View
                    key={si}
                    style={{
                      flexDirection: "row", alignItems: "center",
                      paddingHorizontal: 14, paddingVertical: 6, minHeight: 54,
                      backgroundColor: set.done ? S.accent + "10" : "transparent",
                    }}
                  >
                    <Text style={{
                      width: 22, color: S.muted, fontSize: 13, fontWeight: "700",
                      textAlign: "center", fontVariant: ["tabular-nums"], marginRight: 6,
                    }}>
                      {si + 1}
                    </Text>

                    <TouchableOpacity
                      onPress={() => cycleTag(exIdx, si)}
                      style={{
                        width: 32, height: 32, borderRadius: 8,
                        borderWidth: 1.5,
                        borderColor: tagBorderColor(set.tag),
                        backgroundColor: tagBgColor(set.tag),
                        alignItems: "center", justifyContent: "center",
                        marginRight: 8,
                      }}
                    >
                      <Text style={{ fontSize: 11, fontWeight: "800", color: tagTextColor(set.tag) }}>
                        {TAG_LABEL[set.tag]}
                      </Text>
                    </TouchableOpacity>

                    <TextInput
                      style={{
                        flex: 1, marginRight: 6, height: 50, borderRadius: 12,
                        backgroundColor: set.done ? S.accent + "18" : S.card2,
                        textAlign: "center", fontSize: 22, fontWeight: "800",
                        color: S.text, fontVariant: ["tabular-nums"],
                        borderWidth: 1, borderColor: set.done ? S.accent + "55" : S.border,
                      }}
                      keyboardType="decimal-pad"
                      value={set.weight}
                      onChangeText={(v) => updateSet(exIdx, si, "weight", v)}
                      placeholder={prev?.weight != null ? String(prev.weight) : "0"}
                      placeholderTextColor={S.muted}
                      editable={!set.done}
                    />

                    <TextInput
                      style={{
                        flex: 1, marginRight: 6, height: 50, borderRadius: 12,
                        backgroundColor: set.done ? S.accent + "18" : S.card2,
                        textAlign: "center", fontSize: 22, fontWeight: "800",
                        color: S.text, fontVariant: ["tabular-nums"],
                        borderWidth: 1, borderColor: set.done ? S.accent + "55" : S.border,
                      }}
                      keyboardType="number-pad"
                      value={set.reps}
                      onChangeText={(v) => updateSet(exIdx, si, "reps", v)}
                      placeholder={prev?.reps != null ? String(prev.reps) : "0"}
                      placeholderTextColor={S.muted}
                      editable={!set.done}
                    />

                    <TouchableOpacity
                      onPress={() => toggleDone(exIdx, si)}
                      style={{
                        width: 50, height: 50, borderRadius: 16,
                        backgroundColor: set.done ? S.accent : S.card2,
                        borderWidth: 1.5, borderColor: set.done ? S.accent : S.border,
                        alignItems: "center", justifyContent: "center",
                      }}
                    >
                      <Text style={{ fontSize: 20, color: set.done ? "#14161A" : S.muted, fontWeight: "800" }}>
                        {set.done ? "✓" : "○"}
                      </Text>
                    </TouchableOpacity>
                  </View>
                );
              })}

              {/* Add set */}
              <TouchableOpacity
                onPress={() => addSet(exIdx)}
                style={{
                  alignItems: "center", paddingVertical: 13,
                  borderTopWidth: 1, borderColor: S.border,
                }}
              >
                <Text style={{ color: S.accent, fontSize: 13, fontWeight: "700" }}>{ru ? "+ Добавить подход" : "+ Add Set"}</Text>
              </TouchableOpacity>
            </View>
          ))}

          {/* Workout note */}
          {!planLoading && (
            <View style={{ marginHorizontal: 16, marginTop: 8, marginBottom: 4 }}>
              <TouchableOpacity
                onPress={() => setNoteExpanded(p => !p)}
                style={{
                  backgroundColor: S.card, borderRadius: noteExpanded ? 20 : 16,
                  borderWidth: 1, borderColor: workoutNote.trim() ? S.accent + "66" : S.border,
                  paddingHorizontal: 16, paddingVertical: 13,
                  flexDirection: "row", alignItems: "center", gap: 10,
                }}
              >
                <Text style={{ fontSize: 16 }}>📝</Text>
                <Text style={{ flex: 1, color: workoutNote.trim() ? S.text : S.muted, fontSize: 14 }}>
                  {workoutNote.trim() || (ru ? "Заметка к тренировке..." : "Workout note...")}
                </Text>
                <Text style={{ color: S.muted, fontSize: 13 }}>{noteExpanded ? "▲" : "▼"}</Text>
              </TouchableOpacity>
              {noteExpanded && (
                <View style={{
                  backgroundColor: S.card, borderBottomLeftRadius: 20, borderBottomRightRadius: 20,
                  borderWidth: 1, borderTopWidth: 0, borderColor: workoutNote.trim() ? S.accent + "66" : S.border,
                  padding: 12,
                }}>
                  <TextInput
                    style={{
                      color: S.text, fontSize: 14, lineHeight: 20,
                      minHeight: 80, textAlignVertical: "top",
                    }}
                    multiline
                    autoFocus
                    placeholder={ru ? "Как прошла тренировка? Самочувствие, нагрузка, погода..." : "How was the workout? Feeling, intensity, notes..."}
                    placeholderTextColor={S.muted}
                    value={workoutNote}
                    onChangeText={setWorkoutNote}
                  />
                  <TouchableOpacity
                    onPress={() => setNoteExpanded(false)}
                    style={{ alignSelf: "flex-end", paddingVertical: 6, paddingHorizontal: 12, backgroundColor: "#C7A86C", borderRadius: 8, marginTop: 8 }}
                  >
                    <Text style={{ color: "#0D3A35", fontWeight: "700", fontSize: 13 }}>{ru ? "Готово" : "Done"}</Text>
                  </TouchableOpacity>
                </View>
              )}
            </View>
          )}

          {/* Add exercise button */}
          {!planLoading && (
            <TouchableOpacity
              onPress={openAddPicker}
              style={{
                marginHorizontal: 16, marginTop: 8,
                borderRadius: 20, borderWidth: 2,
                borderColor: S.accent + "44", borderStyle: "dashed",
                paddingVertical: 18, alignItems: "center",
                backgroundColor: S.card,
              }}
            >
              <Text style={{ color: S.accent, fontSize: 15, fontWeight: "700" }}>{ru ? "+ Упражнение" : "+ Exercise"}</Text>
            </TouchableOpacity>
          )}
        </ScrollView>

        {/* Finish button */}
        <View style={{
          paddingHorizontal: 16, paddingTop: 10,
          paddingBottom: Platform.OS === "ios" ? 8 : 16,
          borderTopWidth: 1, borderColor: S.border,
          backgroundColor: S.bg,
        }}>
          <TouchableOpacity
            style={{ backgroundColor: "#C7A86C", borderRadius: 20, paddingVertical: 18, alignItems: "center", shadowColor: "#C7A86C", shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.22, shadowRadius: 16, elevation: 4 }}
            onPress={finishWorkout}
            disabled={saving}
          >
            {saving
              ? <ActivityIndicator color="#0D3A35" />
              : <Text style={{ color: "#0D3A35", fontWeight: "800", fontSize: 16 }}>{ru ? "Завершить тренировку" : "Finish Workout"}</Text>
            }
          </TouchableOpacity>
        </View>

        {/* Rest timer — inside KAV as flex row, not absolute */}
        {restTimer.active && (
          <View style={{
            backgroundColor: S.card, borderTopWidth: 1, borderColor: S.border,
            paddingHorizontal: 20, paddingTop: 14, paddingBottom: Platform.OS === "ios" ? 28 : 20,
          }}>
            {/* Duration chips */}
            <View style={{ flexDirection: "row", gap: 8, marginBottom: 12 }}>
              {([60, 90, 120] as const).map(d => (
                <TouchableOpacity key={d}
                  onPress={() => { setRestDuration(d); setRestTimer({ active: true, remaining: d, total: d }); }}
                  style={{ flex: 1, paddingVertical: 6, borderRadius: 8, alignItems: "center", backgroundColor: restTimer.total === d ? "#C7A86C18" : "transparent", borderWidth: 1, borderColor: restTimer.total === d ? "#C7A86C" : S.border }}>
                  <Text style={{ color: restTimer.total === d ? "#C7A86C" : S.muted, fontSize: 12, fontWeight: "700" }}>
                    {d}{ru ? "с" : "s"}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
              <Text style={{ color: S.textSub, fontSize: 13, fontWeight: "600" }}>{ru ? "Отдых" : "Rest"}</Text>
              <Text style={{ color: S.accent, fontSize: 28, fontWeight: "900", fontVariant: ["tabular-nums"] }}>
                {fmtTime(restTimer.remaining)}
              </Text>
              <TouchableOpacity onPress={() => setRestTimer((p) => ({ ...p, active: false }))}>
                <Text style={{ color: S.muted, fontSize: 13 }}>{ru ? "Пропустить" : "Skip"}</Text>
              </TouchableOpacity>
            </View>
            <View style={{ backgroundColor: S.border, borderRadius: 4, height: 4, overflow: "hidden" }}>
              <View style={{
                backgroundColor: S.accent, height: 4, borderRadius: 4,
                width: `${(restTimer.remaining / restTimer.total) * 100}%`,
              }} />
            </View>
          </View>
        )}
      </KeyboardAvoidingView>

      {/* Cancel workout confirmation modal */}
      <Modal visible={cancelConfirm} transparent animationType="fade">
        <View style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.65)", justifyContent: "center", alignItems: "center", padding: 28 }}>
          <View style={{ backgroundColor: S.card, borderRadius: 24, padding: 24, width: "100%", gap: 12, borderWidth: 1, borderColor: S.border }}>
            <Text style={{ color: S.text, fontSize: 18, fontWeight: "800", textAlign: "center" }}>
              {ru ? "Отменить тренировку?" : "Cancel workout?"}
            </Text>
            <Text style={{ color: S.muted, fontSize: 14, textAlign: "center", lineHeight: 20 }}>
              {ru ? "Прогресс не сохранится" : "Progress will not be saved"}
            </Text>
            <View style={{ flexDirection: "row", gap: 10, marginTop: 8 }}>
              <TouchableOpacity
                style={{ flex: 1, backgroundColor: S.card2, borderRadius: 16, paddingVertical: 14, alignItems: "center", borderWidth: 1, borderColor: S.border }}
                onPress={() => setCancelConfirm(false)}
              >
                <Text style={{ color: S.text, fontWeight: "600", fontSize: 15 }}>{ru ? "Нет" : "No"}</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={{ flex: 1, backgroundColor: S.red, borderRadius: 16, paddingVertical: 14, alignItems: "center" }}
                onPress={() => { setCancelConfirm(false); router.replace("/(tabs)/workout"); }}
              >
                <Text style={{ color: "#fff", fontWeight: "700", fontSize: 15 }}>{ru ? "Да, выйти" : "Yes, exit"}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* PR celebration modal */}
      <Modal visible={prModal !== null} transparent animationType="fade">
        <View style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.72)", justifyContent: "center", alignItems: "center", padding: 24 }}>
          <Confetti active={prModal !== null} />
          <View style={{ backgroundColor: S.card, borderRadius: 28, padding: 28, width: "100%", gap: 16, alignItems: "center", borderWidth: 1, borderColor: "#C7A86C33" }}>
            <View style={{ width: 72, height: 72, borderRadius: 36, backgroundColor: "#C7A86C22", alignItems: "center", justifyContent: "center" }}>
              <Trophy size={36} color="#C7A86C" weight="fill" />
            </View>
            <Text style={{ color: S.text, fontSize: 22, fontWeight: "900", textAlign: "center", letterSpacing: -0.5 }}>
              {ru
                ? `${prModal?.count === 1 ? "Новый рекорд!" : `${prModal?.count} новых рекорда!`}`
                : `${prModal?.count} new PR${prModal?.count !== 1 ? "s" : ""}!`}
            </Text>
            <Text style={{ color: S.muted, fontSize: 14, textAlign: "center" }}>
              {ru ? "Побит личный рекорд в:" : "You set a new personal record in:"}
            </Text>
            <View style={{ width: "100%", gap: 8 }}>
              {prModal?.exercises.map(ex => (
                <View key={ex} style={{ flexDirection: "row", alignItems: "center", gap: 10, backgroundColor: "#C7A86C12", borderRadius: 12, padding: 12, borderWidth: 1, borderColor: "#C7A86C28" }}>
                  <Trophy size={14} color="#C7A86C" weight="fill" />
                  <Text style={{ color: S.text, fontWeight: "700", fontSize: 14, flex: 1 }}>{ex}</Text>
                </View>
              ))}
            </View>
            <View style={{ flexDirection: "row", gap: 10, width: "100%", marginTop: 4 }}>
              <TouchableOpacity
                style={{ flex: 1, backgroundColor: S.card2, borderRadius: 16, paddingVertical: 14, alignItems: "center", borderWidth: 1, borderColor: S.border }}
                onPress={() => { setPrModal(null); setTmplModalVisible(true); }}>
                <Text style={{ color: S.muted, fontWeight: "600", fontSize: 14 }}>{ru ? "Шаблон" : "Template"}</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={{ flex: 2, backgroundColor: "#C7A86C", borderRadius: 16, paddingVertical: 14, alignItems: "center" }}
                onPress={() => { setPrModal(null); router.replace("/(tabs)/workout"); }}>
                <Text style={{ color: "#0D3A35", fontWeight: "800", fontSize: 15 }}>{ru ? "Готово!" : "Done!"}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Exercise picker / swap modal */}
      <Modal
        visible={pickerVisible}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => { setPickerVisible(false); setSelectedGroup(null); setSwapTarget(null); }}
      >
        <View style={{ flex: 1, backgroundColor: S.bg }}>
          {/* Modal header */}
          <View style={{
            paddingHorizontal: 20, paddingTop: 20, paddingBottom: 16,
            backgroundColor: S.card, borderBottomWidth: 1, borderColor: S.border,
            flexDirection: "row", alignItems: "center", justifyContent: "space-between",
          }}>
            <View style={{ flex: 1 }}>
              <Text style={{ color: S.text, fontSize: 17, fontWeight: "700" }}>
                {isSwapMode
                  ? `${ru ? "Заменить:" : "Replace:"} ${exercises[swapTarget!]?.name ?? ""}`
                  : (pickerGroupToShow ? (ru ? pickerGroupToShow : (MUSCLE_GROUP_EN[pickerGroupToShow] ?? pickerGroupToShow)) : (ru ? "Группа мышц" : "Muscle Group"))}
              </Text>
              {isSwapMode && (
                <Text style={{ color: S.muted, fontSize: 12, marginTop: 2 }}>
                  {ru ? "Тап → мгновенная замена" : "Tap → instant swap"}
                </Text>
              )}
            </View>
            <TouchableOpacity
              onPress={() => { setPickerVisible(false); setSelectedGroup(null); setSwapTarget(null); }}
              style={{ padding: 4 }}
            >
              <X size={22} color={S.muted} weight="light" />
            </TouchableOpacity>
          </View>

          <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 48 }}>
            {!pickerGroupToShow ? (
              /* Muscle group grid (add mode only) */
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 12 }}>
                {GROUPS.map((g) => {
                  const cfg = MUSCLE_GROUP_CONFIG[g];
                  return (
                    <TouchableOpacity
                      key={g}
                      style={{
                        width: "47%", borderRadius: 20, borderWidth: 1,
                        borderColor: S.border, backgroundColor: S.card, padding: 18,
                      }}
                      onPress={() => setSelectedGroup(g)}
                    >
                      <View style={{ marginBottom: 10 }}>
                        <GroupIcon group={g} color={cfg.accent} size={28} />
                      </View>
                      <Text style={{ color: S.text, fontWeight: "700", fontSize: 15 }}>{ru ? g : (MUSCLE_GROUP_EN[g] ?? g)}</Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            ) : (
              /* Exercise list */
              <View style={{ gap: 8 }}>
                {!isSwapMode && (
                  <TouchableOpacity
                    style={{ marginBottom: 8, flexDirection: "row", alignItems: "center" }}
                    onPress={() => setSelectedGroup(null)}
                  >
                    <Text style={{ color: S.cyan, fontSize: 14 }}>{ru ? "← Все группы" : "← All groups"}</Text>
                  </TouchableOpacity>
                )}
                {getExercisesByGroup(pickerGroupToShow)
                  .filter((ex) => isSwapMode ? !addedNames.has(ex.name) || ex.name === exercises[swapTarget!]?.name : true)
                  .map((ex) => {
                    const isCurrentExercise = isSwapMode && ex.name === exercises[swapTarget!]?.name;
                    return (
                      <TouchableOpacity
                        key={ex.name}
                        style={{
                          backgroundColor: isCurrentExercise ? S.accent + "18" : S.card,
                          borderRadius: 16,
                          borderWidth: 1,
                          borderColor: isCurrentExercise ? S.accent + "55" : S.border,
                          paddingHorizontal: 16, paddingVertical: 14,
                          flexDirection: "row", alignItems: "center",
                        }}
                        onPress={() => handlePickerExerciseTap(ex)}
                      >
                        <View style={{ flex: 1 }}>
                          <Text style={{ color: isCurrentExercise ? S.accent : S.text, fontWeight: "600", fontSize: 14 }}>
                            {ru ? ex.name : ex.nameEn}
                            {isCurrentExercise ? "  ✓" : ""}
                          </Text>
                          <Text style={{ color: S.muted, fontSize: 12, marginTop: 2 }}>
                            {ex.defaultSets} {ru ? "подх." : "sets"} × {ex.defaultReps} {ru ? "повт." : "reps"}
                          </Text>
                        </View>
                        <Text style={{ color: isSwapMode ? S.accent : S.accent, fontWeight: "800", fontSize: 22 }}>
                          {isSwapMode ? "⇄" : "+"}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
              </View>
            )}
          </ScrollView>
        </View>
      </Modal>
    </SafeAreaView>
  );
}
