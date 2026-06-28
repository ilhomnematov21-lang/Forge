import { View } from "react-native";
import { useSettings } from "../../lib/settings-context";

export function StepDots({ step, total = 4 }: { step: number; total?: number }) {
  const { colors: S } = useSettings();
  return (
    <View style={{ flexDirection: "row", gap: 6, justifyContent: "center" }}>
      {Array.from({ length: total }, (_, i) => (
        <View
          key={i}
          style={{
            width: i === step - 1 ? 20 : 6,
            height: 6,
            borderRadius: 3,
            backgroundColor: i < step ? S.accent : S.border,
          }}
        />
      ))}
    </View>
  );
}

// Required by Expo Router — shared utility file, not a screen
export default function SharedPlaceholder() { return null; }
