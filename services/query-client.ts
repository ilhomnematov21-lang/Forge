import { QueryClient, onlineManager } from "@tanstack/react-query";
import { createAsyncStoragePersister } from "@tanstack/query-async-storage-persister";
import AsyncStorage from "@react-native-async-storage/async-storage";
import NetInfo from "@react-native-community/netinfo";
import { supabase } from "../lib/supabase";
import type { FinishWorkoutVars } from "../hooks/use-workouts";

// Привязываем React Query к сетевому состоянию устройства
onlineManager.setEventListener((setOnline) =>
  NetInfo.addEventListener((state) => setOnline(!!state.isConnected)),
);

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime:            2 * 60 * 1000,
      gcTime:               7 * 24 * 60 * 60 * 1000, // 7 дней — кэш переживёт перезапуск
      retry:                1,
      refetchOnWindowFocus: false,
      networkMode:          "offlineFirst", // читаем из кэша даже без сети
    },
    mutations: {
      // networkMode: "online" (по умолчанию) — мутации ставятся на паузу
      // при отсутствии сети и выполняются при её появлении
    },
  },
});

// ─── Регистрируем mutationFn по ключам ───────────────────────────────────────
// React Query не может сериализовать функции в AsyncStorage.
// setMutationDefaults — единственный способ возобновить паузированные мутации
// после перезапуска приложения (resumePausedMutations вызывается в onSuccess).
// Вода и еда используют networkMode:"always" и не паузируются — defaults не нужны.

// Один RPC-вызов (finish_workout, см. supabase/migrations/20260722000000_atomic_rpcs.sql) —
// workout → workout_exercises → workout_sets вставляются в одной транзакции на сервере.
// user_id уже в vars.workout.user_id — getUser нужен только для валидации сессии.
queryClient.setMutationDefaults(["finish_workout"], {
  mutationFn: async (vars: FinishWorkoutVars) => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error("Unauthorized");
    const { error } = await supabase.rpc("finish_workout", {
      p_workout: vars.workout,
      p_workout_exercises: vars.workout_exercises,
      p_workout_sets: vars.workout_sets,
    });
    if (error) throw error;
  },
});

export const asyncStoragePersister = createAsyncStoragePersister({
  storage: AsyncStorage,
  key:     "forge-rq-v1",
  throttleTime: 1000,
});
