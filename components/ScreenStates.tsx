import React from "react";
import { View, Text, ActivityIndicator, TouchableOpacity } from "react-native";
import { WarningCircle, MagnifyingGlass } from "phosphor-react-native";
import { useSettings } from "../lib/settings-context";

export function ScreenLoader() {
  const { colors: S } = useSettings();
  return (
    <View style={{ flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: S.bg }}>
      <ActivityIndicator size="large" color={S.accent} />
    </View>
  );
}

export function ScreenError({
  message,
  onRetry,
}: {
  message?: string;
  onRetry?: () => void;
}) {
  const { colors: S, lang } = useSettings();
  return (
    <View
      style={{
        flex: 1,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: S.bg,
        padding: 32,
        gap: 16,
      }}
    >
      <WarningCircle size={40} color={S.muted} weight="light" />
      <Text
        style={{
          fontFamily: "HankenGrotesk_400Regular",
          fontSize: 15,
          color: S.textSub,
          textAlign: "center",
          lineHeight: 22,
        }}
      >
        {message ?? (lang === "ru" ? "Что-то пошло не так" : "Something went wrong")}
      </Text>
      {onRetry && (
        <TouchableOpacity
          onPress={onRetry}
          style={{
            marginTop: 8,
            paddingHorizontal: 24,
            paddingVertical: 12,
            backgroundColor: S.accent,
            borderRadius: 14,
          }}
        >
          <Text
            style={{
              fontFamily: "HankenGrotesk_600SemiBold",
              fontSize: 14,
              color: "#0D3A35",
            }}
          >
            {lang === "ru" ? "Повторить" : "Retry"}
          </Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

export function ScreenEmpty({
  message,
  icon,
}: {
  message: string;
  icon?: React.ReactNode;
}) {
  const { colors: S } = useSettings();
  return (
    <View
      style={{
        alignItems: "center",
        justifyContent: "center",
        padding: 40,
        gap: 12,
      }}
    >
      {icon ?? <MagnifyingGlass size={36} color={S.muted} weight="light" />}
      <Text
        style={{
          fontFamily: "HankenGrotesk_400Regular",
          fontSize: 14,
          color: S.muted,
          textAlign: "center",
          lineHeight: 20,
        }}
      >
        {message}
      </Text>
    </View>
  );
}
