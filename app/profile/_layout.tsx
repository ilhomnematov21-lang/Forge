import { Stack } from "expo-router";

export default function ProfileLayout() {
  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: "#0d0d0d" },
        headerTintColor: "#22d3ee",
        headerTitleStyle: { fontWeight: "700", color: "#ffffff" },
        headerBackTitle: "Назад",
        contentStyle: { backgroundColor: "#0d0d0d" },
      }}
    />
  );
}
