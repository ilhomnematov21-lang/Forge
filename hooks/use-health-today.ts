import { useQuery } from "@tanstack/react-query";
import { supabase } from "../lib/supabase";
import { useUser } from "./use-user";

export interface HealthToday {
  steps: number | null;
  heartRate: number | null;
  sleepHours: number | null;
}

function todayStart() {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d.toISOString();
}

export function useHealthToday() {
  const { data: user } = useUser();
  return useQuery<HealthToday>({
    queryKey: ["health_today", user?.id],
    enabled: !!user?.id,
    staleTime: 5 * 60 * 1000,
    queryFn: async () => {
      const { data } = await supabase
        .from("health_logs")
        .select("type, value")
        .eq("user_id", user!.id)
        .gte("logged_at", todayStart())
        .order("logged_at", { ascending: false });

      const result: HealthToday = { steps: null, heartRate: null, sleepHours: null };
      for (const row of (data ?? []) as { type: string; value: number }[]) {
        if (row.type === "steps"      && result.steps     === null) result.steps     = row.value;
        if (row.type === "heart_rate" && result.heartRate === null) result.heartRate = row.value;
        if (row.type === "sleep_hours"&& result.sleepHours=== null) result.sleepHours= row.value;
      }
      return result;
    },
  });
}
