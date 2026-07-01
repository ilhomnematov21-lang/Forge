import { useState, useEffect, useRef } from "react";
import {
  View, Text, TextInput, TouchableOpacity,
  KeyboardAvoidingView, Platform, ActivityIndicator, ScrollView,
} from "react-native";
import { Alert } from "../../components/ForgeAlert";
import { router } from "expo-router";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Barbell } from "phosphor-react-native";
import { supabase } from "../../lib/supabase";
import { useSettings } from "../../lib/settings-context";
import { getSavedAccounts, saveAccount, removeAccount } from "../../lib/saved-accounts";

const schema = z.object({
  email:    z.string().email("Введите корректный email"),
  password: z.string().min(6, "Минимум 6 символов"),
});
type FormData = z.infer<typeof schema>;

export default function LoginScreen() {
  const { colors: S } = useSettings();
  const [loading,       setLoading]       = useState(false);
  const [savedAccounts, setSavedAccounts] = useState<string[]>([]);
  const [failCount,     setFailCount]     = useState(0);
  const [cooldownUntil, setCooldownUntil] = useState(0);
  const passwordRef = useRef<TextInput>(null);

  const { control, handleSubmit, setValue, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { email: "", password: "" },
  });

  useEffect(() => {
    getSavedAccounts().then(setSavedAccounts);
  }, []);

  function pickAccount(email: string) {
    setValue("email", email);
    setTimeout(() => passwordRef.current?.focus(), 100);
  }

  async function deleteSaved(email: string) {
    await removeAccount(email);
    setSavedAccounts(prev => prev.filter(e => e !== email));
  }

  async function onSubmit(data: FormData) {
    const now = Date.now();
    if (cooldownUntil > now) {
      const secs = Math.ceil((cooldownUntil - now) / 1000);
      Alert.alert("Слишком много попыток", `Подождите ${secs} сек. перед следующей попыткой`);
      return;
    }
    setLoading(true);
    const { error } = await supabase.auth.signInWithPassword({
      email:    data.email,
      password: data.password,
    });
    setLoading(false);
    if (error) {
      const next = failCount + 1;
      if (next >= 5) {
        setFailCount(0);
        setCooldownUntil(Date.now() + 30_000);
        Alert.alert("Слишком много попыток", "Вход заблокирован на 30 секунд");
      } else {
        setFailCount(next);
        Alert.alert("Ошибка входа", error.message);
      }
    } else {
      setFailCount(0);
      await saveAccount(data.email);
    }
  }

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: S.bg }}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <ScrollView
        contentContainerStyle={{ flexGrow: 1 }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={{ flex: 1, justifyContent: "center", paddingHorizontal: 24, paddingVertical: 48 }}>

          {/* Лого */}
          <View style={{ alignItems: "center", marginBottom: 36 }}>
            <View style={{
              width: 72, height: 72, borderRadius: 20,
              backgroundColor: S.accent + "1A",
              borderWidth: 1.5, borderColor: S.accent + "44",
              alignItems: "center", justifyContent: "center", marginBottom: 14,
            }}>
              <Barbell size={34} color={S.accent} weight="light" />
            </View>
            <Text style={{ fontSize: 28, fontWeight: "900", color: S.text, letterSpacing: -1 }}>Forge</Text>
            <Text style={{ color: S.textSub, marginTop: 6, fontSize: 14 }}>Твой личный тренер и нутрициолог</Text>
          </View>

          {/* Сохранённые аккаунты */}
          {savedAccounts.length > 0 && (
            <View style={{ marginBottom: 24 }}>
              <Text style={{ color: S.muted, fontSize: 11, fontWeight: "700", letterSpacing: 0.8, textTransform: "uppercase", marginBottom: 10 }}>
                Быстрый вход
              </Text>
              <View style={{ gap: 8 }}>
                {savedAccounts.map((email) => (
                  <TouchableOpacity
                    key={email}
                    onPress={() => pickAccount(email)}
                    activeOpacity={0.75}
                    style={{
                      flexDirection: "row", alignItems: "center", gap: 12,
                      backgroundColor: S.card, borderRadius: 16,
                      borderWidth: 1, borderColor: S.border,
                      paddingHorizontal: 14, paddingVertical: 12,
                    }}
                  >
                    <View style={{
                      width: 38, height: 38, borderRadius: 20,
                      backgroundColor: S.accent + "22",
                      alignItems: "center", justifyContent: "center",
                      flexShrink: 0,
                    }}>
                      <Text style={{ color: S.accent, fontWeight: "800", fontSize: 16 }}>
                        {email[0].toUpperCase()}
                      </Text>
                    </View>
                    <Text style={{ color: S.text, fontSize: 14, fontWeight: "600", flex: 1 }} numberOfLines={1}>
                      {email}
                    </Text>
                    <TouchableOpacity
                      onPress={() => deleteSaved(email)}
                      hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                    >
                      <Text style={{ color: S.muted, fontSize: 20, lineHeight: 22 }}>×</Text>
                    </TouchableOpacity>
                  </TouchableOpacity>
                ))}
              </View>

              {/* Разделитель */}
              <View style={{ flexDirection: "row", alignItems: "center", gap: 10, marginTop: 20, marginBottom: 4 }}>
                <View style={{ flex: 1, height: 1, backgroundColor: S.border }} />
                <Text style={{ color: S.muted, fontSize: 12 }}>или войди вручную</Text>
                <View style={{ flex: 1, height: 1, backgroundColor: S.border }} />
              </View>
            </View>
          )}

          {/* Форма */}
          <View style={{ gap: 16 }}>
            <View>
              <Text style={{ color: S.text, fontWeight: "600", marginBottom: 6 }}>Email</Text>
              <Controller
                control={control}
                name="email"
                render={({ field: { onChange, value } }) => (
                  <TextInput
                    style={{
                      backgroundColor: S.card, borderWidth: 1,
                      borderColor: errors.email ? S.red : S.border,
                      borderRadius: 16, paddingHorizontal: 16, paddingVertical: 14,
                      fontSize: 15, color: S.text,
                    }}
                    placeholder="you@example.com"
                    placeholderTextColor={S.muted}
                    keyboardType="email-address"
                    autoCapitalize="none"
                    onChangeText={onChange}
                    value={value}
                    returnKeyType="next"
                    onSubmitEditing={() => passwordRef.current?.focus()}
                  />
                )}
              />
              {errors.email && (
                <Text style={{ color: S.red, fontSize: 12, marginTop: 4 }}>{errors.email.message}</Text>
              )}
            </View>

            <View>
              <Text style={{ color: S.text, fontWeight: "600", marginBottom: 6 }}>Пароль</Text>
              <Controller
                control={control}
                name="password"
                render={({ field: { onChange, value } }) => (
                  <TextInput
                    ref={passwordRef}
                    style={{
                      backgroundColor: S.card, borderWidth: 1,
                      borderColor: errors.password ? S.red : S.border,
                      borderRadius: 16, paddingHorizontal: 16, paddingVertical: 14,
                      fontSize: 15, color: S.text,
                    }}
                    placeholder="••••••••"
                    placeholderTextColor={S.muted}
                    secureTextEntry
                    onChangeText={onChange}
                    value={value}
                    returnKeyType="done"
                    onSubmitEditing={handleSubmit(onSubmit)}
                  />
                )}
              />
              {errors.password && (
                <Text style={{ color: S.red, fontSize: 12, marginTop: 4 }}>{errors.password.message}</Text>
              )}
            </View>

            <TouchableOpacity
              style={{
                backgroundColor: "#C7A86C", borderRadius: 16,
                paddingVertical: 16, alignItems: "center", marginTop: 8,
              }}
              onPress={handleSubmit(onSubmit)}
              disabled={loading}
            >
              {loading
                ? <ActivityIndicator color="#0D3A35" />
                : <Text style={{ color: "#0D3A35", fontWeight: "800", fontSize: 17 }}>Войти</Text>
              }
            </TouchableOpacity>
          </View>

          {/* Новый аккаунт — только через онбординг */}
          <TouchableOpacity
            onPress={() => router.replace("/onboarding/welcome")}
            style={{ alignItems: "center", marginTop: 24, paddingVertical: 8 }}
          >
            <Text style={{ color: S.muted, fontSize: 14 }}>
              Нет аккаунта?{" "}
              <Text style={{ color: S.accent, fontWeight: "600" }}>Начать с нуля</Text>
            </Text>
          </TouchableOpacity>

        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
