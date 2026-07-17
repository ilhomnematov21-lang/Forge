import { Stack } from "expo-router";
import { useSettings } from "../../lib/settings-context";

export default function NutritionLayout() {
  const { colors: S } = useSettings();
  return (
    <Stack screenOptions={{
      headerStyle: { backgroundColor: S.bg },
      headerTintColor: S.accent,
      headerTitleStyle: { fontFamily: "HankenGrotesk_600SemiBold", color: S.text },
    }}>
      <Stack.Screen name="add" options={{ presentation: "card" }} />
      <Stack.Screen name="scan" options={{ title: "Сканировать штрих-код", headerShown: false }} />
      <Stack.Screen name="add-food" options={{ title: "Добавить продукт", presentation: "card" }} />
    </Stack>
  );
}
