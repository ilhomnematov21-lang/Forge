import { useQuery } from "@tanstack/react-query";
import { supabase } from "../lib/supabase";
import { useUser } from "./use-user";
import { calcStreak } from "../lib/achievements";

export function useWorkoutStreak() {
  const { data: user } = useUser();
  return useQuery({
    queryKey: ["workout_streak", user?.id],
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from("workouts")
        .select("started_at")
        .eq("user_id", user!.id)
        .not("finished_at", "is", null)
        .order("started_at", { ascending: false })
        .limit(90);
      if (error) throw error;
      return calcStreak(((data ?? []) as { started_at: string }[]).map((w) => w.started_at));
    },
    enabled: !!user?.id,
    staleTime: 5 * 60 * 1000,
  });
}
