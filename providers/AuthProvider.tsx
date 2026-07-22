import { useEffect, useState, type ReactNode } from "react";
import { View, Text, ActivityIndicator, Platform, TouchableOpacity } from "react-native";
import { router } from "expo-router";
import * as SecureStore from "expo-secure-store";
import { Barbell } from "phosphor-react-native";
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
import { track } from "../lib/track";
import { logger } from "../lib/logger";
import { queryClient } from "../services/query-client";
import type { Session } from "@supabase/supabase-js";

function getGateColors(dark: boolean) {
  return {
    bg:     dark ? "#0D3A35" : "#EDE5CB",
    card:   dark ? "#123F3A" : "#F8F3E4",
    border: dark ? "rgba(199,168,108,0.18)" : "rgba(120,84,20,0.2)",
    accent: dark ? "#C7A86C" : "#7A4E10",
    text:   dark ? "#E9EBE4" : "#120800",
    muted:  dark ? "rgba(177,183,171,0.5)" : "#7A5218",
  };
}

// Гейт запуска приложения: грузит шрифты, восстанавливает сессию и статус
// онбординга, и либо показывает loading/error-экран, либо рендерит children
// (остальное дерево провайдеров ещё не смонтировано на этом этапе).
export function AuthProvider({ children }: { children: ReactNode }) {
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
  // "loading" — ещё не проверяли; "done"/"not_done" — известный статус онбординга;
  // "error" — сеть/БД недоступны и статус не выяснить. Раньше catch молча
  // считал онбординг пройденным (onboardingDone = true), что на сессии с
  // проблемной сетью пускало необновлённый профиль прямо в (tabs) вместо
  // онбординга — тихий баг, который выглядел как "профиль не сохранился".
  const [onboardingStatus, setOnboardingStatus] =
    useState<"loading" | "done" | "not_done" | "error">("loading");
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
    setOnboardingStatus("loading");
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
      // Нет строки профиля (data === null, ещё не создан триггером/гонка) —
      // это не ошибка, а "новый юзер", поэтому онбординг не пройден.
      setOnboardingStatus(data?.onboarding_completed ? "done" : "not_done");
    } catch (err) {
      // Сеть/БД недоступны — статус реально неизвестен. Раньше это тихо
      // считалось "онбординг пройден" и пускало в (tabs) с потенциально
      // неполным профилем; теперь показываем экран с повтором.
      logger.error("AuthProvider", "checkProfile failed", err, { userId: sess.user.id });
      setOnboardingStatus("error");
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
        setOnboardingStatus("loading");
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
    // "loading" — ждём checkProfile; "error" — рендерим retry-экран ниже,
    // роутинг не делаем, пока пользователь не подтвердит повтор.
    if (onboardingStatus === "loading" || onboardingStatus === "error") return;
    router.replace(onboardingStatus === "done" ? "/(tabs)" : "/onboarding/welcome");
  }, [session, initialized, onboardingStatus]);

  if (!initialized || !fontsLoaded) {
    const { bg, card, border, accent, text, muted } = getGateColors(loadingTheme === "dark");
    const label = "FITNESS APP";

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

  if (session && onboardingStatus === "error") {
    const { bg, card, border, accent, text, muted } = getGateColors(loadingTheme === "dark");

    return (
      <View style={{ flex: 1, justifyContent: "center", alignItems: "center", backgroundColor: bg, paddingHorizontal: 32 }}>
        <Text style={{ fontSize: 18, fontWeight: "800", color: text, marginBottom: 8, textAlign: "center" }}>
          Не удалось загрузить профиль
        </Text>
        <Text style={{ fontSize: 14, color: muted, marginBottom: 24, textAlign: "center" }}>
          Проверьте подключение к интернету и попробуйте ещё раз
        </Text>
        <TouchableOpacity
          onPress={() => checkProfile(session)}
          style={{
            backgroundColor: card, borderWidth: 1, borderColor: border,
            borderRadius: 16, paddingHorizontal: 28, paddingVertical: 14,
          }}
        >
          <Text style={{ color: accent, fontWeight: "700", fontSize: 15 }}>Повторить</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return <>{children}</>;
}
