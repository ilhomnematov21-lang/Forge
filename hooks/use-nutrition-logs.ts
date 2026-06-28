import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "../lib/supabase";
import { useUser } from "./use-user";
import type { FoodLog } from "../types/database";

function dateKey(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function dateRange(date: Date) {
  const start = new Date(date.getFullYear(), date.getMonth(), date.getDate(), 0, 0, 0, 0).toISOString();
  const end   = new Date(date.getFullYear(), date.getMonth(), date.getDate(), 23, 59, 59, 999).toISOString();
  return { start, end };
}

export function useFoodLogs(date: Date) {
  const { data: user } = useUser();
  const { start, end } = dateRange(date);
  return useQuery<FoodLog[]>({
    queryKey: ["food_logs", dateKey(date), user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("food_logs")
        .select("*")
        .eq("user_id", user!.id)
        .gte("logged_at", start)
        .lte("logged_at", end)
        .order("logged_at", { ascending: true });
      if (error) throw error;
      return (data ?? []) as FoodLog[];
    },
    enabled: !!user?.id,
    staleTime: 60 * 1000,
  });
}

export function useWaterLogs(date: Date) {
  const { data: user } = useUser();
  const { start, end } = dateRange(date);
  return useQuery<{ id: string; amount_ml: number }[]>({
    queryKey: ["water_logs", dateKey(date), user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("water_logs")
        .select("id, amount_ml")
        .eq("user_id", user!.id)
        .gte("logged_at", start)
        .lte("logged_at", end)
        .order("logged_at", { ascending: true });
      if (error) throw error;
      return (data ?? []) as { id: string; amount_ml: number }[];
    },
    enabled: !!user?.id,
    staleTime: 60 * 1000,
  });
}

export function useDeleteFoodLog() {
  const queryClient = useQueryClient();
  const { data: user } = useUser();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("food_logs").delete().eq("id", id).eq("user_id", user!.id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["food_logs"] });
    },
  });
}

export function useAddWaterLog() {
  const queryClient = useQueryClient();
  const { data: user } = useUser();
  return useMutation({
    mutationFn: async (amount_ml: number) => {
      const { data, error } = await (supabase as any)
        .from("water_logs")
        .insert({ user_id: user!.id, amount_ml, logged_at: new Date().toISOString() })
        .select("id, amount_ml")
        .single();
      if (error) throw error;
      return data as { id: string; amount_ml: number };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["water_logs"] });
    },
  });
}

export function useDeleteWaterLog() {
  const queryClient = useQueryClient();
  const { data: user } = useUser();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("water_logs").delete().eq("id", id).eq("user_id", user!.id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["water_logs"] });
    },
  });
}
