import "react-native-get-random-values";
import "../services/notifications";
import { Stack } from "expo-router";
import { PersistQueryClientProvider } from "@tanstack/react-query-persist-client";
import { queryClient, asyncStoragePersister } from "../services/query-client";
import { SettingsProvider } from "../lib/settings-context";
import { AuthProvider } from "../providers/AuthProvider";
import { ForgeAlertRoot } from "../components/ForgeAlert";
import { ErrorBoundary } from "../components/ErrorBoundary";

export default function RootLayout() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <PersistQueryClientProvider
          client={queryClient}
          persistOptions={{ persister: asyncStoragePersister }}
          onSuccess={() => {
            // Кэш восстановлен из AsyncStorage — запускаем паузированные мутации.
            // invalidateQueries после — чтобы UI показал актуальные данные.
            queryClient.resumePausedMutations().then(() => {
              queryClient.invalidateQueries({ queryKey: ["water_logs"] });
              queryClient.invalidateQueries({ queryKey: ["food_logs"] });
              queryClient.invalidateQueries({ queryKey: ["workouts"] });
            });
          }}
        >
          <SettingsProvider>
            <Stack screenOptions={{ headerShown: false }}>
              <Stack.Screen name="(auth)" />
              <Stack.Screen name="(tabs)" />
              <Stack.Screen name="onboarding" options={{ headerShown: false }} />
              <Stack.Screen name="workout"   options={{ headerShown: false }} />
              <Stack.Screen name="profile"   options={{ headerShown: false }} />
              <Stack.Screen name="nutrition" options={{ headerShown: false }} />
              <Stack.Screen name="settings"  options={{ headerShown: true, presentation: "card" }} />
            </Stack>
            <ForgeAlertRoot />
          </SettingsProvider>
        </PersistQueryClientProvider>
      </AuthProvider>
    </ErrorBoundary>
  );
}
