import { supabase } from "./supabase";

export interface WorkoutBonus {
  bonusKcal:     number;
  bonusProtein:  number;
  explanation:   string;   // "Ноги, Грудь · 45 мин"
  muscles:       string[];
  workoutCount:  number;
  totalMinutes:  number;
  completedSets: number;
}

// ─── Коэффициенты ─────────────────────────────────────────────────────────────
// 5 ккал/мин — консервативная середина диапазона 3–8 ккал/мин для силовых (ACSM 2021).
//   Занижаем, чтобы не переоценивать расход.
// 3 ккал/подход — маргинальная стоимость одного выполненного подхода:
//   ~30 с активной работы + вклад EPOC сверх того, что уже учтено длительностью.
// 0.15/4 г белка на ккал надбавки — MPS повышен 24–48 ч после силовой;
//   при сессии 300 ккал → ~11 г белка, соответствует диапазону 10–25 г допнагрузки.
const RATE_MIN       = 5;         // ккал на минуту
const RATE_SET       = 3;         // ккал на подход
const PROTEIN_COEFF  = 0.15 / 4;  // граммов белка на ккал надбавки
const MIN_BONUS_KCAL = 100;       // минимум за любую завершённую тренировку
const MAX_BONUS_KCAL = 600;       // кап — ~2-часовая сессия с 50 подходами

export async function computeWorkoutBonus(userId: string): Promise<WorkoutBonus | null> {
  const now        = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
  const todayEnd   = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);

  // 1. Завершённые тренировки сегодня (finished_at != null — только по факту)
  const { data: workouts } = await (supabase.from("workouts") as any)
    .select("id, duration_seconds")
    .eq("user_id", userId)
    .gte("started_at", todayStart.toISOString())
    .lte("started_at", todayEnd.toISOString())
    .not("finished_at", "is", null) as
    { data: { id: string; duration_seconds: number | null }[] | null };

  if (!workouts?.length) return null;

  const workoutIds   = workouts.map(w => w.id);
  const totalSeconds = workouts.reduce((s, w) => s + (w.duration_seconds ?? 0), 0);
  const totalMinutes = Math.max(1, Math.round(totalSeconds / 60));

  // 2. Упражнения + группы мышц
  const { data: weRows } = await (supabase.from("workout_exercises") as any)
    .select("id, exercises(muscle_group)")
    .in("workout_id", workoutIds) as
    { data: { id: string; exercises: { muscle_group: string } | null }[] | null };

  const weIds  = (weRows ?? []).map(r => r.id);
  const groups = (weRows ?? [])
    .map(r => r.exercises?.muscle_group)
    .filter(Boolean) as string[];
  const muscles = [...new Set(groups)];

  // 3. Количество завершённых подходов
  let completedSets = 0;
  if (weIds.length) {
    const { data: sets } = await supabase
      .from("workout_sets")
      .select("completed")
      .in("workout_exercise_id", weIds)
      .eq("completed", true);
    completedSets = sets?.length ?? 0;
  }

  // 4. Формула (с капом)
  const rawKcal    = Math.floor(totalMinutes * RATE_MIN + completedSets * RATE_SET);
  const bonusKcal  = Math.max(MIN_BONUS_KCAL, Math.min(MAX_BONUS_KCAL, rawKcal));
  const bonusProtein = Math.round(bonusKcal * PROTEIN_COEFF);

  const muscleStr = muscles.length ? muscles.slice(0, 3).join(", ") : "Силовая";
  const explanation = `${muscleStr} · ${totalMinutes} мин`;

  return {
    bonusKcal, bonusProtein, explanation,
    muscles, workoutCount: workouts.length, totalMinutes, completedSets,
  };
}
