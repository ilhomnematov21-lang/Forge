import { useQuery } from "@tanstack/react-query";
import { supabase } from "../lib/supabase";
import { useUser } from "./use-user";
import type { BodyLog, Workout } from "../types/database";

export type Period = "7d" | "30d" | "90d";

function periodStart(p: Period): string {
  const d = new Date();
  d.setDate(d.getDate() - (p === "7d" ? 7 : p === "30d" ? 30 : 90));
  return d.toISOString();
}

export interface ProgressRawData {
  bodyLogs: BodyLog[];
  workouts:  Workout[];
  foodLogs:  { calories: number; logged_at: string }[];
  waterLogs: { amount_ml: number; logged_at: string }[];
}

export function useProgressData(period: Period) {
  const { data: user } = useUser();
  return useQuery<ProgressRawData>({
    queryKey: ["progress_data", period, user?.id],
    queryFn: async () => {
      const start = periodStart(period);
      const [logsRes, workoutsRes, foodRes, waterRes] = await Promise.all([
        supabase
          .from("body_logs")
          .select("*")
          .eq("user_id", user!.id)
          .gte("logged_at", start)
          .order("logged_at", { ascending: true }),
        supabase
          .from("workouts")
          .select("*")
          .eq("user_id", user!.id)
          .gte("started_at", start)
          .order("started_at", { ascending: false }),
        supabase
          .from("food_logs")
          .select("calories, logged_at")
          .eq("user_id", user!.id)
          .gte("logged_at", start),
        supabase
          .from("water_logs")
          .select("amount_ml, logged_at")
          .eq("user_id", user!.id)
          .gte("logged_at", start),
      ]);
      return {
        bodyLogs:  logsRes.data ?? [],
        workouts:  workoutsRes.data ?? [],
        foodLogs:  foodRes.data ?? [],
        waterLogs: waterRes.data ?? [],
      };
    },
    enabled: !!user?.id,
    staleTime: 3 * 60 * 1000,
  });
}

export function useLatestBodyLog() {
  const { data: user } = useUser();
  return useQuery<BodyLog | null>({
    queryKey: ["latest_body_log", user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("body_logs")
        .select("*")
        .eq("user_id", user!.id)
        .order("logged_at", { ascending: false })
        .limit(1)
        .maybeSingle();
      if (error) throw error;
      return data ?? null;
    },
    enabled: !!user?.id,
    staleTime: 5 * 60 * 1000,
  });
}
