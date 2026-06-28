import { useQuery } from "@tanstack/react-query";
import { supabase } from "../lib/supabase";
import { useUser } from "./use-user";

export function useAchievementCount() {
  const { data: user } = useUser();
  return useQuery({
    queryKey: ["achievement_count", user?.id],
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from("user_achievements")
        .select("key")
        .eq("user_id", user!.id);
      if (error) throw error;
      return (data ?? []).length as number;
    },
    enabled: !!user?.id,
    staleTime: 5 * 60 * 1000,
  });
}
