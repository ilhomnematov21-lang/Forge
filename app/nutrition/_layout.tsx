import { Stack } from "expo-router";

export default function NutritionLayout() {
  return (
    <Stack>
      <Stack.Screen name="add" options={{ presentation: "card" }} />
      <Stack.Screen name="scan" options={{ title: "Сканировать штрих-код", headerShown: false }} />
      <Stack.Screen name="add-food" options={{ title: "Добавить продукт", presentation: "card" }} />
    </Stack>
  );
}
