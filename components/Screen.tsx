import React from "react";
import { View, ScrollView, KeyboardAvoidingView, Platform, ViewStyle } from "react-native";
import { useSettings } from "../lib/settings-context";

interface ScreenProps {
  children: React.ReactNode;
  scroll?: boolean;
  padded?: boolean;
  centered?: boolean;
  keyboardAvoiding?: boolean;
  paddingTop?: number;
  gap?: number;
  style?: ViewStyle;
  contentStyle?: ViewStyle;
}

export function Screen({
  children,
  scroll = false,
  padded = true,
  centered = false,
  keyboardAvoiding = false,
  paddingTop = 58,
  gap = 18,
  style,
  contentStyle,
}: ScreenProps) {
  const { colors: S } = useSettings();

  const baseStyle: ViewStyle = { flex: 1, backgroundColor: S.bg };
  const innerStyle: ViewStyle = {
    paddingTop,
    paddingBottom: 40,
    ...(padded && { paddingHorizontal: 22 }),
    ...(gap > 0 && { gap }),
    ...(centered && { alignItems: "center", justifyContent: "center" }),
    ...contentStyle,
  };

  const inner = scroll ? (
    <ScrollView
      style={[baseStyle, style]}
      contentContainerStyle={innerStyle}
      showsVerticalScrollIndicator={false}
    >
      {children}
    </ScrollView>
  ) : (
    <View style={[baseStyle, innerStyle, style]}>{children}</View>
  );

  if (keyboardAvoiding) {
    return (
      <KeyboardAvoidingView
        style={{ flex: 1, backgroundColor: S.bg }}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        {inner}
      </KeyboardAvoidingView>
    );
  }

  return inner;
}
