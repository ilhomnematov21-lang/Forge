import "../global.css";
import { useEffect, useState } from "react";
import { track } from "../lib/track";
import { View, Text, ActivityIndicator, Platform } from "react-native";
import { Stack, router } from "expo-router";
import * as SecureStore from "expo-secure-store";
import { Barbell } from "phosphor-react-native";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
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
import type { Session } from "@supabase/supabase-js";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 2 * 60 * 1000,
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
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
      // Если профиль найден — берём флаг. Если данных нет — считаем онбординг пройденным
      // чтобы не гонять авторизованного пользователя на приветствие при сетевых ошибках.
      setOnboardingDone((data as any)?.onboarding_completed ?? true);
    } catch {
      // Таймаут или сетевая ошибка — предполагаем, что онбординг уже пройден
      setOnboardingDone(true);
    }
  }

  useEffect(() => {
    // Fallback: force-initialize after 8s even if Supabase hangs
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
        await checkProfile(session);
      } else {
        setOnboardingDone(null);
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
    <QueryClientProvider client={queryClient}>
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
      </SettingsProvider>
    </QueryClientProvider>
  );
}
