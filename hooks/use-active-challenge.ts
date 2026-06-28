import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "../lib/supabase";
import { useUser } from "./use-user";
import type { UserProgramProgress } from "../types/database";

export function useActiveChallenge() {
  const { data: user } = useUser();
  return useQuery<UserProgramProgress | null>({
    queryKey: ["active_challenge", user?.id],
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from("user_program_progress")
        .select("*")
        .eq("user_id", user!.id)
        .eq("is_active", true)
        .order("last_activity_at", { ascending: false })
        .limit(1)
        .maybeSingle();
      if (error) throw error;
      return (data as UserProgramProgress) ?? null;
    },
    enabled: !!user?.id,
    staleTime: 2 * 60 * 1000,
  });
}

export function useDismissChallenge() {
  const queryClient = useQueryClient();
  const { data: user } = useUser();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await (supabase as any)
        .from("user_program_progress")
        .update({ is_active: false })
        .eq("id", id)
        .eq("user_id", user!.id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["active_challenge", user?.id] });
    },
  });
}
