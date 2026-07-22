import { useState, useEffect } from "react";
import { Modal, View, Text, TouchableOpacity } from "react-native";
import * as Haptics from "expo-haptics";
import { useSettings } from "../lib/settings-context";

// ─── Типы (намеренно совместимы с сигнатурой Alert.alert) ─────────────────────
export type ForgeAlertButton = {
  text: string;
  onPress?: () => void;
  style?: "default" | "cancel" | "destructive";
};

type AlertState = {
  title:    string;
  message?: string;
  buttons:  ForgeAlertButton[];
};

// ─── Imperative API ────────────────────────────────────────────────────────────
// Вызывается как Alert.alert — замена во всём приложении без изменения логики.
type ShowFn = (title: string, message?: string, buttons?: ForgeAlertButton[]) => void;
let _show: ShowFn | null = null;

export function forgeAlert(title: string, message?: string, buttons?: ForgeAlertButton[]) {
  if (_show) {
    _show(title, message, buttons);
  } else {
    // Резерв: если компонент ещё не смонтирован (cold start)
    // eslint-disable-next-line @typescript-eslint/no-require-imports -- синхронный доступ к нативному Alert как fallback
    const { Alert: RNAlert } = require("react-native");
    RNAlert.alert(title, message, buttons);
  }
}

// Drop-in замена объекта Alert из react-native — совместима со всеми вызовами Alert.alert(...)
export const Alert = { alert: forgeAlert } as const;

// ─── Root-компонент (монтируется один раз в _layout.tsx) ──────────────────────
export function ForgeAlertRoot() {
  const { colors: S } = useSettings();
  const [state, setState] = useState<AlertState | null>(null);

  useEffect(() => {
    _show = (title, message, buttons) => {
      setState({ title, message, buttons: buttons?.length ? buttons : [{ text: "OK" }] });
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    };
    return () => { _show = null; };
  }, []);

  function dismiss(onPress?: () => void) {
    setState(null);
    onPress?.();
  }

  if (!state) return null;

  const { title, message, buttons } = state;
  const cancelBtn = buttons.find(b => b.style === "cancel");
  const row = buttons.length <= 2;

  return (
    <Modal transparent animationType="fade" visible statusBarTranslucent>
      {/* Backdrop — тап по нему закрывает если есть кнопка cancel */}
      <TouchableOpacity
        style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.58)", justifyContent: "center", alignItems: "center", padding: 36 }}
        activeOpacity={1}
        onPress={cancelBtn ? () => dismiss(cancelBtn.onPress) : undefined}
      >
        {/* Карточка — тап не проваливается */}
        <TouchableOpacity activeOpacity={1} style={{ width: "100%", maxWidth: 320 }}>
          <View style={{
            backgroundColor: S.card,
            borderRadius: 20,
            borderWidth: 1,
            borderColor: S.border,
            overflow: "hidden",
            shadowColor: "#000",
            shadowOffset: { width: 0, height: 10 },
            shadowOpacity: 0.35,
            shadowRadius: 24,
            elevation: 16,
          }}>
            {/* Заголовок + сообщение */}
            <View style={{ paddingHorizontal: 24, paddingTop: 24, paddingBottom: message ? 16 : 24 }}>
              <Text style={{
                color: S.text,
                fontSize: 16,
                fontFamily: "HankenGrotesk_700Bold",
                textAlign: "center",
                letterSpacing: -0.2,
              }}>
                {title}
              </Text>
              {message ? (
                <Text style={{
                  color: S.textSub,
                  fontSize: 13.5,
                  textAlign: "center",
                  lineHeight: 19,
                  marginTop: 8,
                }}>
                  {message}
                </Text>
              ) : null}
            </View>

            {/* Разделитель */}
            <View style={{ height: 1, backgroundColor: S.border }} />

            {/* Кнопки */}
            <View style={{ flexDirection: row ? "row" : "column" }}>
              {buttons.map((btn, i) => {
                const isLast        = i === buttons.length - 1;
                const isDestructive = btn.style === "destructive";
                const isCancel      = btn.style === "cancel";
                const color         = isDestructive ? S.red : isCancel ? S.textSub : S.accent;
                const weight        = isCancel ? "HankenGrotesk_400Regular" : "HankenGrotesk_600SemiBold";

                return (
                  <TouchableOpacity
                    key={i}
                    onPress={() => dismiss(btn.onPress)}
                    activeOpacity={0.65}
                    style={{
                      flex:            row ? 1 : undefined,
                      paddingVertical: 14,
                      paddingHorizontal: 8,
                      alignItems:      "center",
                      justifyContent:  "center",
                      borderRightWidth: row && !isLast ? 1 : 0,
                      borderBottomWidth: !row && !isLast ? 1 : 0,
                      borderColor:     S.border,
                    }}
                  >
                    <Text style={{ color, fontSize: 15, fontFamily: weight }}>
                      {btn.text}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        </TouchableOpacity>
      </TouchableOpacity>
    </Modal>
  );
}
