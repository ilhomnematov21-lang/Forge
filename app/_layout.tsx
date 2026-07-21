import "react-native-get-random-values";
import { useEffect, useState } from "react";
import { track } from "../lib/track";
import { View, Text, ActivityIndicator, Platform } from "react-native";
import { Stack, router } from "expo-router";
import * as SecureStore from "expo-secure-store";
import { Barbell } from "phosphor-react-native";
import { QueryClient } from "@tanstack/react-query";
import { PersistQueryClientProvider } from "@tanstack/react-query-persist-client";
import { createAsyncStoragePersister } from "@tanstack/query-async-storage-persister";
import AsyncStorage from "@react-native-async-storage/async-storage";
import NetInfo from "@react-native-community/netinfo";
import { onlineManager } from "@tanstack/react-query";
import * as Notifications from "expo-notifications";
import { useFonts } from "expo-font";
import {
  Newsreader_400Regular,
  Newsreader_400Regular_Italic,
  Newsreader_500Medium,
} from "@expo-google-fonts/newsreader";
import {
  HankenGrotesk_300Light,
  HankenGrotesk_400Regular,
  HankenGrotesk_500Medium,
  HankenGrotesk_600SemiBold,
  HankenGrotesk_700Bold,
} from "@expo-google-fonts/hanken-grotesk";
import { supabase } from "../lib/supabase";
import { SettingsProvider } from "../lib/settings-context";
import { ForgeAlertRoot } from "../components/ForgeAlert";
import { ErrorBoundary } from "../components/ErrorBoundary";
import type { FinishWorkoutVars } from "../hooks/use-workouts";
import type { Session } from "@supabase/supabase-js";

// Привязываем React Query к сетевому состоянию устройства
onlineManager.setEventListener((setOnline) =>
  NetInfo.addEventListener((state) => setOnline(!!state.isConnected)),
);

const queryClient = new QueryClient({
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

// 3 батч-запроса (workout → workout_exercises → workout_sets).
// user_id уже в vars.workout.user_id — getUser нужен только для валидации сессии.
queryClient.setMutationDefaults(["finish_workout"], {
  mutationFn: async (vars: FinishWorkoutVars) => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error("Unauthorized");
    const { error: w } = await (supabase.from("workouts") as any).insert(vars.workout);
    if (w) throw w;
    if (vars.workout_exercises.length) {
      const { error: we } = await (supabase.from("workout_exercises") as any).insert(vars.workout_exercises);
      if (we) throw we;
    }
    if (vars.workout_sets.length) {
      const { error: ws } = await (supabase.from("workout_sets") as any).insert(vars.workout_sets);
      if (ws) throw ws;
    }
  },
});

const asyncStoragePersister = createAsyncStoragePersister({
  storage: AsyncStorage,
  key:     "forge-rq-v1",
  throttleTime: 1000,
});

if (Platform.OS !== "web") {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowAlert:  true,
      shouldPlaySound:  true,
      shouldSetBadge:   false,
      shouldShowBanner: true,
      shouldShowList:   true,
    }),
  });
}

export default function RootLayout() {
  return (
    <ErrorBoundary>
      <RootLayoutInner />
    </ErrorBoundary>
  );
}

function RootLayoutInner() {
  const [fontsLoaded] = useFonts({
    Newsreader_400Regular,
    Newsreader_400Regular_Italic,
    Newsreader_500Medium,
    HankenGrotesk_300Light,
    HankenGrotesk_400Regular,
    HankenGrotesk_500Medium,
    HankenGrotesk_600SemiBold,
    HankenGrotesk_700Bold,
  });

  const [session,       setSession]       = useState<Session | null>(null);
  const [initialized,   setInitialized]   = useState(false);
  const [onboardingDone, setOnboardingDone] = useState<boolean | null>(null);
  const [loadingTheme,  setLoadingTheme]  = useState<"dark" | "light">("dark");

  useEffect(() => {
    (async () => {
      try {
        const saved = Platform.OS === "web"
          ? localStorage.getItem("app_theme")
          : await SecureStore.getItemAsync("app_theme");
        if (saved === "light" || saved === "dark") setLoadingTheme(saved);
      } catch {}
    })();
  }, []);

  async function checkProfile(sess: Session) {
    try {
      const timeout = new Promise<{ data: null }>(
        (_, rej) => setTimeout(() => rej(new Error("timeout")), 6000)
      );
      const query = supabase
        .from("profiles")
        .select("onboarding_completed")
        .eq("id", sess.user.id)
        .maybeSingle()
        .then((r) => ({ data: r.data }));
      const { data } = await Promise.race([query, timeout]);
      setOnboardingDone((data as any)?.onboarding_completed ?? true);
    } catch {
      setOnboardingDone(true);
    }
  }

  useEffect(() => {
    const fallback = setTimeout(() => setInitialized(true), 8000);

    supabase.auth.getSession().then(async ({ data: { session } }) => {
      clearTimeout(fallback);
      setSession(session);
      if (session) {
        track("app_open");
        await checkProfile(session);
      }
      setInitialized(true);
    }).catch(() => {
      clearTimeout(fallback);
      setInitialized(true);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (event !== "SIGNED_IN" && event !== "SIGNED_OUT") return;
      setSession(session);
      if (session) {
        // Кэш useUser()/useProfile() мог остаться от предыдущей сессии (или быть
        // пустым от запроса до входа) — без явной инвалидации он не обновится
        // до истечения staleTime, и все зависимые запросы/мутации будут работать
        // с неверным пользователем.
        queryClient.invalidateQueries({ queryKey: ["auth", "user"] });
        queryClient.invalidateQueries({ queryKey: ["profile"] });
        await checkProfile(session);
      } else {
        setOnboardingDone(null);
        // Очищаем кэш при выходе — данные другого пользователя не должны утекать
        queryClient.clear();
      }
    });

    return () => { subscription.unsubscribe(); clearTimeout(fallback); };
  }, []);

  useEffect(() => {
    if (!initialized) return;
    if (!session) {
      router.replace("/onboarding/welcome");
      return;
    }
    if (onboardingDone === null) return;
    router.replace(onboardingDone ? "/(tabs)" : "/onboarding/welcome");
  }, [session, initialized, onboardingDone]);

  if (!initialized || !fontsLoaded) {
    const dark = loadingTheme === "dark";
    const bg     = dark ? "#0D3A35" : "#EDE5CB";
    const card   = dark ? "#123F3A" : "#F8F3E4";
    const border = dark ? "rgba(199,168,108,0.18)" : "rgba(120,84,20,0.2)";
    const accent = dark ? "#C7A86C" : "#7A4E10";
    const text   = dark ? "#E9EBE4" : "#120800";
    const muted  = dark ? "rgba(177,183,171,0.5)" : "#7A5218";
    const label  = "FITNESS APP";

    return (
      <View style={{ flex: 1, justifyContent: "center", alignItems: "center", backgroundColor: bg }}>
        <View style={{
          width: 80, height: 80, borderRadius: 24,
          backgroundColor: card,
          borderWidth: 1, borderColor: border,
          alignItems: "center", justifyContent: "center",
          marginBottom: 28,
          shadowColor: accent, shadowOffset: { width: 0, height: 8 },
          shadowOpacity: 0.18, shadowRadius: 24, elevation: 6,
        }}>
          <Barbell size={36} color={accent} weight="light" />
        </View>
        <Text style={{ fontSize: 26, fontWeight: "900", color: text, letterSpacing: -1, marginBottom: 6 }}>
          Forge
        </Text>
        <Text style={{ fontSize: 11, color: muted, letterSpacing: 2.5, marginBottom: 52 }}>
          {label}
        </Text>
        <ActivityIndicator size="small" color={accent} />
      </View>
    );
  }

  return (
    <PersistQueryClientProvider
      client={queryClient}
      persistOptions={{ persister: asyncStoragePersister }}
      onSuccess={() => {
        // Кэш восстановлен из AsyncStorage — запускаем паузированные мутации.
        // invalidateQueries после — чтобы UI показал актуальные данные.
        queryClient.resumePausedMutations().then(() => {
          queryClient.invalidateQueries({ queryKey: ["water_logs"] });
          queryClient.invalidateQueries({ queryKey: ["food_logs"] });
          queryClient.invalidateQueries({ queryKey: ["workouts"] });
        });
      }}
    >
      <SettingsProvider>
        <Stack screenOptions={{ headerShown: false }}>
          <Stack.Screen name="(auth)" />
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="onboarding" options={{ headerShown: false }} />
          <Stack.Screen name="workout"   options={{ headerShown: false }} />
          <Stack.Screen name="profile"   options={{ headerShown: false }} />
          <Stack.Screen name="nutrition" options={{ headerShown: false }} />
          <Stack.Screen name="settings"  options={{ headerShown: true, presentation: "card" }} />
        </Stack>
        <ForgeAlertRoot />
      </SettingsProvider>
    </PersistQueryClientProvider>
  );
}
