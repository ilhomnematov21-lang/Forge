import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";
import { logger } from "./logger";

const KEY = "saved_accounts_v1";
const MAX = 3;

async function read(): Promise<string | null> {
  if (Platform.OS === "web") return localStorage.getItem(KEY);
  return SecureStore.getItemAsync(KEY);
}
function write(value: string): void {
  if (Platform.OS === "web") { localStorage.setItem(KEY, value); return; }
  SecureStore.setItemAsync(KEY, value);
}

export async function getSavedAccounts(): Promise<string[]> {
  try {
    const raw = await read();
    if (!raw) return [];
    return JSON.parse(raw) as string[];
  } catch (err) {
    logger.warn("saved-accounts", "getSavedAccounts: corrupted stored data", { error: String(err) });
    return [];
  }
}

export async function saveAccount(email: string): Promise<void> {
  const current = await getSavedAccounts();
  const updated = [email, ...current.filter(e => e !== email)].slice(0, MAX);
  write(JSON.stringify(updated));
}

export async function removeAccount(email: string): Promise<void> {
  const current = await getSavedAccounts();
  write(JSON.stringify(current.filter(e => e !== email)));
}
