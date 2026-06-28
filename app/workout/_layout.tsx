import { Stack } from "expo-router";

export default function WorkoutLayout() {
  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: "#0D0F12" },
        headerTintColor: "#C8F03C",
        headerTitleStyle: { fontWeight: "700", color: "#F2F4F7" },
        headerBackTitle: "Назад",
        contentStyle: { backgroundColor: "#0D0F12" },
      }}
    >
      <Stack.Screen name="exercises"       options={{ title: "Упражнения" }} />
      <Stack.Screen name="exercise-detail" options={{ title: "Упражнение" }} />
      <Stack.Screen name="active"          options={{ title: "Тренировка", headerShown: false }} />
      <Stack.Screen name="builder"         options={{ title: "Конструктор", headerShown: false }} />
    </Stack>
  );
}
