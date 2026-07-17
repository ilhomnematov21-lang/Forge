import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "../lib/supabase";
import { useUser } from "./use-user";

export function useAiRemaining(feature: string, limit: number) {
  const { data: user } = useUser();
  const queryClient = useQueryClient();
  const queryKey = ["ai_usage_remaining", feature, user?.id];

  const query = useQuery<number>({
    queryKey,
    enabled: !!user?.id,
    staleTime: 20 * 1000,
    queryFn: async () => {
      const todayStart = new Date();
      todayStart.setHours(0, 0, 0, 0);
      const { count } = await (supabase as any)
        .from("ai_usage")
        .select("id", { count: "exact", head: true })
        .eq("user_id", user!.id)
        .eq("feature", feature)
        .gte("created_at", todayStart.toISOString());
      return Math.max(0, limit - (count ?? 0));
    },
  });

  return {
    remaining: query.data ?? limit,
    refresh: () => queryClient.invalidateQueries({ queryKey }),
  };
}
