import { useQuery } from "@tanstack/react-query";
import { supabase } from "../lib/supabase";
import { useUser } from "./use-user";

function todayStart() {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d.toISOString();
}

export function useTodayWorkouts() {
  const { data: user } = useUser();
  return useQuery({
    queryKey: ["workouts", "today", user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("workouts")
        .select("id, duration_seconds")
        .eq("user_id", user!.id)
        .gte("started_at", todayStart())
        .not("finished_at", "is", null);
      if (error) throw error;
      const wArr = (data ?? []) as { duration_seconds: number | null }[];
      return {
        count:   wArr.length,
        totalMin: Math.round(wArr.reduce((s, w) => s + (w.duration_seconds ?? 0), 0) / 60),
      };
    },
    enabled: !!user?.id,
    staleTime: 2 * 60 * 1000,
  });
}
