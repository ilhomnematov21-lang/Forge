import { useEffect, useState } from "react";
import { View, Text, ActivityIndicator, TouchableOpacity } from "react-native";
import * as Linking from "expo-linking";
import { router } from "expo-router";
import { XCircle } from "phosphor-react-native";
import { supabase } from "../../lib/supabase";
import { useSettings } from "../../lib/settings-context";

// Supabase кладёт токены либо в hash-фрагмент (#access_token=...),
// либо в query (?code=...) — берём всё после первого "?" или "#".
function parseParams(url: string): Record<string, string> {
  const params: Record<string, string> = {};
  const q = url.indexOf("?");
  const h = url.indexOf("#");
  const idx = q === -1 ? h : h === -1 ? q : Math.min(q, h);
  if (idx === -1) return params;
  for (const pair of url.slice(idx + 1).split("&")) {
    const eq = pair.indexOf("=");
    if (eq === -1) continue;
    params[decodeURIComponent(pair.slice(0, eq))] = decodeURIComponent(pair.slice(eq + 1));
  }
  return params;
}

export default function AuthConfirmScreen() {
  const { colors: S } = useSettings();
  const url = Linking.useURL();
  const [status, setStatus]   = useState<"working" | "error">("working");
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (!url) return;
    const params = parseParams(url);

    if (params.error) {
      setStatus("error");
      setMessage(params.error_description ?? params.error);
      return;
    }

    (async () => {
      try {
        // Только PKCE (code) — code_verifier хранится локально на устройстве,
        // где была начата регистрация, поэтому чужую ссылку с "сырыми" токенами
        // подделать нельзя (в отличие от access_token/refresh_token в URL).
        if (params.code) {
          const { error } = await supabase.auth.exchangeCodeForSession(params.code);
          if (error) throw error;
        } else {
          throw new Error("Ссылка недействительна или устарела");
        }
        // onAuthStateChange в _layout.tsx подхватит сессию и перенаправит сам
        router.replace("/(tabs)");
      } catch (e: any) {
        setStatus("error");
        setMessage(e.message ?? "Не удалось подтвердить почту");
      }
    })();
  }, [url]);

  return (
    <View style={{ flex: 1, backgroundColor: S.bg, alignItems: "center", justifyContent: "center", padding: 24 }}>
      {status === "working" ? (
        <>
          <ActivityIndicator size="large" color={S.accent} />
          <Text style={{ color: S.text, marginTop: 16, fontSize: 15 }}>Подтверждаем почту...</Text>
        </>
      ) : (
        <>
          <XCircle size={56} color={S.red} weight="light" />
          <Text style={{ color: S.text, fontWeight: "700", fontSize: 17, marginTop: 16, textAlign: "center" }}>
            Не удалось подтвердить
          </Text>
          <Text style={{ color: S.muted, fontSize: 14, marginTop: 8, textAlign: "center" }}>{message}</Text>
          <TouchableOpacity
            onPress={() => router.replace("/(auth)/login")}
            style={{ backgroundColor: "#C7A86C", borderRadius: 16, paddingVertical: 14, paddingHorizontal: 28, marginTop: 24 }}
          >
            <Text style={{ color: "#0D3A35", fontWeight: "800" }}>Ко входу</Text>
          </TouchableOpacity>
        </>
      )}
    </View>
  );
}
