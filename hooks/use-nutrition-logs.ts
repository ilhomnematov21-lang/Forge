import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { v4 as uuidv4 } from "uuid";
import { supabase } from "../lib/supabase";
import { useUser } from "./use-user";
import type { FoodLog, MealType } from "../types/database";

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

// ─── Вода ─────────────────────────────────────────────────────────────────────
export interface AddWaterVars {
  amount_ml:  number;
  logged_at:  string; // фиксируем момент нажатия, чтобы после перезапуска время было верным
}

export function useAddWaterLog() {
  const queryClient = useQueryClient();
  const { data: user } = useUser();

  return useMutation({
    networkMode: "always", // never pause — avoid isPending stuck forever
    mutationFn: async ({ amount_ml, logged_at }: AddWaterVars) => {
      if (!user) throw new Error("Not authenticated");
      const id = uuidv4();
      const { data, error } = await (supabase as any)
        .from("water_logs")
        .insert({ id, user_id: user.id, amount_ml, logged_at })
        .select("id, amount_ml")
        .single();
      if (error) throw error;
      return data as { id: string; amount_ml: number };
    },
    onMutate: async ({ amount_ml }) => {
      await queryClient.cancelQueries({ queryKey: ["water_logs"] });
      const snapshot = queryClient.getQueriesData<{ id: string; amount_ml: number }[]>({
        queryKey: ["water_logs"],
      });
      const tempId = uuidv4();
      queryClient.setQueriesData<{ id: string; amount_ml: number }[]>(
        { queryKey: ["water_logs"] },
        (old) => (Array.isArray(old) ? old : []).concat({ id: tempId, amount_ml }),
      );
      return { snapshot };
    },
    onError: (_err, _vars, ctx) => {
      if (ctx?.snapshot) {
        for (const [key, data] of ctx.snapshot) {
          queryClient.setQueryData(key, data);
        }
      }
    },
    onSettled: () => {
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

// ─── Еда ──────────────────────────────────────────────────────────────────────
interface AddFoodVars {
  food_name:  string;
  calories:   number;
  protein_g:  number;
  fat_g:      number;
  carbs_g:    number;
  amount_g:   number;
  meal_type:  MealType;
  logged_at:  string;
}

export function useAddFoodLog() {
  const queryClient = useQueryClient();
  const { data: user } = useUser();
  const todayKey = dateKey(new Date());

  return useMutation<void, Error, AddFoodVars>({
    networkMode: "always", // never pause — avoid isPending stuck forever
    mutationFn: async (vars) => {
      if (!user) throw new Error("Not authenticated");
      const id = uuidv4();
      const { error } = await (supabase.from("food_logs") as any).insert({
        id,
        user_id: user.id,
        ...vars,
      });
      if (error) throw error;
    },
    onMutate: async (vars) => {
      await queryClient.cancelQueries({ queryKey: ["food_logs"] });
      const snapshot = queryClient.getQueriesData<FoodLog[]>({ queryKey: ["food_logs"] });

      // Оптимистично добавляем в кэш сегодняшнего дня
      const optimisticEntry: FoodLog = {
        id:         uuidv4(),
        user_id:    user!.id,
        created_at: vars.logged_at,
        ...vars,
      } as FoodLog;

      queryClient.setQueriesData<FoodLog[]>(
        { queryKey: ["food_logs", todayKey] },
        (old) => (Array.isArray(old) ? old : []).concat(optimisticEntry),
      );
      return { snapshot };
    },
    onError: (_err, _vars, ctx: any) => {
      if (ctx?.snapshot) {
        for (const [key, data] of ctx.snapshot) {
          queryClient.setQueryData(key, data);
        }
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["food_logs"] });
    },
  });
}
