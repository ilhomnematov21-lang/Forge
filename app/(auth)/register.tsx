import { useState } from "react";
import {
  View, Text, TextInput, TouchableOpacity,
  KeyboardAvoidingView, Platform, ActivityIndicator, ScrollView,
} from "react-native";
import { Alert } from "../../components/ForgeAlert";
import { Link, router, useLocalSearchParams } from "expo-router";
import { ArrowLeft } from "phosphor-react-native";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { supabase } from "../../lib/supabase";
import { useSettings } from "../../lib/settings-context";
import type { Goal, ActivityLevel } from "../../types/database";

const schema = z.object({
  name:            z.string().min(2, "Введите имя"),
  email:           z.string().email("Введите корректный email"),
  password:        z.string().min(6, "Минимум 6 символов"),
  confirmPassword: z.string(),
}).refine(d => d.password === d.confirmPassword, {
  message: "Пароли не совпадают",
  path: ["confirmPassword"],
});
type FormData = z.infer<typeof schema>;

const FIELDS = [
  { name: "name" as const,            label: "Имя",              placeholder: "Иван",            secure: false, keyboard: "default" as const },
  { name: "email" as const,           label: "Email",            placeholder: "you@example.com", secure: false, keyboard: "email-address" as const },
  { name: "password" as const,        label: "Пароль",           placeholder: "••••••••",        secure: true,  keyboard: "default" as const },
  { name: "confirmPassword" as const, label: "Повторите пароль", placeholder: "••••••••",        secure: true,  keyboard: "default" as const },
];

export default function RegisterScreen() {
  const { colors: S } = useSettings();
  const [loading, setLoading] = useState(false);

  // Plan params passed from onboarding/result.tsx
  const params = useLocalSearchParams<{
    prefilledName?: string;
    goal?:      string;
    gender?:    string;
    age?:       string;
    height?:    string;
    weight?:    string;
    activity?:  string;
    calories?:  string;
    protein?:   string;
    fat?:       string;
    carbs?:     string;
  }>();

  const hasPlan = !!(params.goal && params.calories);

  const { control, handleSubmit, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      name:            params.prefilledName ?? "",
      email:           "",
      password:        "",
      confirmPassword: "",
    },
  });

  async function onSubmit(data: FormData) {
    setLoading(true);
    try {
      const { data: authData, error } = await supabase.auth.signUp({
        email: data.email,
        password: data.password,
        options: { data: { name: data.name }, emailRedirectTo: "forge://auth/confirm" },
      });

      if (error) {
        Alert.alert("Ошибка", error.message);
        return;
      }

      const session = authData.session;

      if (session) {
        // Auto-confirm active — сохраняем профиль сразу
        const upsertData: Record<string, unknown> = {
          id:                   session.user.id,
          name:                 data.name,
          onboarding_completed: hasPlan,
        };

        if (hasPlan) {
          upsertData.goal             = params.goal as Goal;
          upsertData.gender           = (params.gender ?? "other") as "male" | "female" | "other";
          upsertData.age              = parseInt(params.age ?? "25", 10);
          upsertData.height_cm        = parseInt(params.height ?? "170", 10);
          upsertData.weight_kg        = parseFloat(params.weight ?? "70");
          upsertData.activity_level   = params.activity as ActivityLevel;
          upsertData.daily_calories_goal = parseInt(params.calories!, 10);
          upsertData.daily_protein_goal  = parseInt(params.protein ?? "0", 10);
          upsertData.daily_fat_goal      = parseInt(params.fat ?? "0", 10);
          upsertData.daily_carbs_goal    = parseInt(params.carbs ?? "0", 10);
        }

        await supabase.from("profiles").upsert(upsertData as any);
        if (hasPlan) {
          // План сохранён — сразу в приложение
          router.replace("/(tabs)");
        }
        // Иначе: onAuthStateChange в _layout.tsx направит в онбординг
      } else {
        // Нужно подтверждение email
        Alert.alert(
          "Проверь почту",
          "Мы отправили ссылку для подтверждения. После подтверждения войди в приложение.",
          [{ text: "OK", onPress: () => router.replace("/(auth)/login") }],
        );
      }
    } catch {
      Alert.alert("Ошибка", "Не удалось создать аккаунт. Проверь соединение.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: S.bg }}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <ScrollView contentContainerStyle={{ flexGrow: 1 }} keyboardShouldPersistTaps="handled">
        <View style={{ flex: 1, justifyContent: "center", paddingHorizontal: 24, paddingVertical: 40 }}>

          {/* Back */}
          <TouchableOpacity
            onPress={() => router.back()}
            hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
            style={{ alignSelf: "flex-start", marginBottom: 24 }}
          >
            <ArrowLeft size={22} color={S.text} weight="light" />
          </TouchableOpacity>

          {/* Header */}
          <View style={{ alignItems: "center", marginBottom: 32 }}>
            <Text style={{ fontSize: 32, fontWeight: "900", color: S.text, letterSpacing: -1 }}>
              {hasPlan ? "Сохранить твой план" : "Создать аккаунт"}
            </Text>
            <Text style={{ color: S.textSub, marginTop: 8, textAlign: "center" }}>
              {hasPlan
                ? "Создай аккаунт — план сохранится автоматически"
                : "Начни отслеживать прогресс уже сегодня"}
            </Text>
          </View>

          {/* Form */}
          <View style={{ gap: 16 }}>
            {FIELDS.map((field) => {
              const err = errors[field.name];
              return (
                <View key={field.name}>
                  <Text style={{ color: S.text, fontWeight: "600", marginBottom: 6 }}>{field.label}</Text>
                  <Controller
                    control={control}
                    name={field.name}
                    render={({ field: { onChange, value } }) => (
                      <TextInput
                        style={{ backgroundColor: S.card, borderWidth: 1, borderColor: err ? S.red : S.border, borderRadius: 16, paddingHorizontal: 16, paddingVertical: 14, fontSize: 15, color: S.text }}
                        placeholder={field.placeholder}
                        placeholderTextColor={S.muted}
                        keyboardType={field.keyboard}
                        autoCapitalize={field.keyboard === "email-address" ? "none" : "words"}
                        secureTextEntry={field.secure}
                        onChangeText={onChange}
                        value={value}
                      />
                    )}
                  />
                  {err && (
                    <Text style={{ color: S.red, fontSize: 12, marginTop: 4 }}>{err.message}</Text>
                  )}
                </View>
              );
            })}

            <TouchableOpacity
              style={{ backgroundColor: "#C7A86C", borderRadius: 16, paddingVertical: 16, alignItems: "center", marginTop: 8 }}
              onPress={handleSubmit(onSubmit)}
              disabled={loading}
            >
              {loading
                ? <ActivityIndicator color="#0D3A35" />
                : <Text style={{ color: "#0D3A35", fontWeight: "800", fontSize: 17 }}>Создать аккаунт</Text>
              }
            </TouchableOpacity>
          </View>

          {/* Login link */}
          <View style={{ flexDirection: "row", justifyContent: "center", marginTop: 24 }}>
            <Text style={{ color: S.textSub }}>Уже есть аккаунт? </Text>
            <Link href="/(auth)/login">
              <Text style={{ color: S.accent, fontWeight: "700" }}>Войти</Text>
            </Link>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
