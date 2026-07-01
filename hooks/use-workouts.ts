import { useQuery } from "@tanstack/react-query";
import { supabase } from "../lib/supabase";

// ─── Тип для оффлайн-мутации финиша тренировки ───────────────────────────────
// Все ID генерируются на клиенте, что позволяет:
// 1. Батч-вставить 3 таблицы за 3 запроса (вместо 2N+1)
// 2. Поставить мутацию в очередь офлайн — и возобновить при появлении сети
export interface FinishWorkoutVars {
  workout: {
    id:               string;
    user_id:          string;
    title:            string;
    started_at:       string;
    finished_at:      string;
    duration_seconds: number;
    notes:            string | null;
  };
  workout_exercises: Array<{
    id:          string;
    workout_id:  string;
    exercise_id: string;
    order_index: number;
  }>;
  workout_sets: Array<{
    id:                  string;
    workout_exercise_id: string;
    set_number:          number;
    weight_kg:           number | null;
    reps:                number | null;
    completed:           boolean;
    tag:                 string;
  }>;
}

// Exercise name → DB UUID. Упражнения — статические данные (seeded раз и навсегда).
// staleTime 24ч, gcTime 7 дней — переживёт перезапуск без сети.
export function useExerciseMap() {
  return useQuery<Record<string, string>>({
    queryKey: ["exercises_map"],
    queryFn: async () => {
      const { data } = await supabase.from("exercises").select("id, name");
      const map: Record<string, string> = {};
      for (const row of (data ?? []) as any[]) map[row.name] = row.id;
      return map;
    },
    staleTime: 24 * 60 * 60 * 1000,
  });
}
