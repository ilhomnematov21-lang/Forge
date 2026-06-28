import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "../lib/supabase";
import { useUser } from "./use-user";

function todayStart() {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d.toISOString();
}

export function useTodayWaterMl() {
  const { data: user } = useUser();
  return useQuery({
    queryKey: ["water_logs", "today_total", user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("water_logs")
        .select("amount_ml")
        .eq("user_id", user!.id)
        .gte("logged_at", todayStart());
      if (error) throw error;
      return (data ?? []).reduce((s: number, l: any) => s + (l.amount_ml ?? 0), 0);
    },
    enabled: !!user?.id,
    staleTime: 60 * 1000,
  });
}

export function useAddWater() {
  const queryClient = useQueryClient();
  const { data: user } = useUser();
  return useMutation({
    mutationFn: async (amount_ml: number) => {
      const { error } = await (supabase as any)
        .from("water_logs")
        .insert({ user_id: user!.id, amount_ml, logged_at: new Date().toISOString() });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["water_logs"] });
    },
  });
}
