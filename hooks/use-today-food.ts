import { useQuery } from "@tanstack/react-query";
import { supabase } from "../lib/supabase";
import { useUser } from "./use-user";

function todayStart() {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d.toISOString();
}

export function useTodayFoodSummary() {
  const { data: user } = useUser();
  return useQuery({
    queryKey: ["food_logs", "today_summary", user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("food_logs")
        .select("calories, protein_g, fat_g, carbs_g")
        .eq("user_id", user!.id)
        .gte("logged_at", todayStart());
      if (error) throw error;
      const logs = data ?? [];
      return {
        calories: Math.round(logs.reduce((s: number, l: any) => s + (l.calories ?? 0), 0)),
        protein:  Math.round(logs.reduce((s: number, l: any) => s + (l.protein_g ?? 0), 0)),
        fat:      Math.round(logs.reduce((s: number, l: any) => s + (l.fat_g ?? 0), 0)),
        carbs:    Math.round(logs.reduce((s: number, l: any) => s + (l.carbs_g ?? 0), 0)),
      };
    },
    enabled: !!user?.id,
    staleTime: 60 * 1000,
  });
}
