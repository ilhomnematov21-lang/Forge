import { Platform } from "react-native";
import * as Notifications from "expo-notifications";

const IS_WEB = Platform.OS === "web";

const WORKOUT_BASE = "sport-ai-workout";
const MEAL_BASE    = "sport-ai-meal";
const WATER_BASE   = "sport-ai-water";

export async function requestNotificationPermissions(): Promise<boolean> {
  if (IS_WEB) return false;
  const { status: existing } = await Notifications.getPermissionsAsync();
  if (existing === "granted") return true;
  const { status } = await Notifications.requestPermissionsAsync();
  return status === "granted";
}

// Cancel all 7 possible day-specific IDs + the old daily ID
async function cancelBase(base: string): Promise<void> {
  if (IS_WEB) return;
  await Promise.all([
    Notifications.cancelScheduledNotificationAsync(base).catch(() => {}),
    ...Array.from({ length: 7 }, (_, i) =>
      Notifications.cancelScheduledNotificationAsync(`${base}-${i}`).catch(() => {})
    ),
  ]);
}

// days: 0=Sun, 1=Mon, …, 6=Sat (JS convention)
// Expo WEEKLY weekday: 1=Sun, 2=Mon, …, 7=Sat
export async function scheduleWorkoutReminder(hour: number, days: number[]): Promise<void> {
  if (IS_WEB) return;
  await cancelBase(WORKOUT_BASE);
  for (const day of days) {
    await Notifications.scheduleNotificationAsync({
      identifier: `${WORKOUT_BASE}-${day}`,
      content: {
        title: "Время тренировки! 💪",
        body:  "Не пропускай тренировку — открой Forge и начни!",
        sound: true,
      },
      trigger: {
        type:    Notifications.SchedulableTriggerInputTypes.WEEKLY,
        weekday: day + 1,
        hour,
        minute:  0,
      },
    });
  }
}

export async function scheduleMealReminder(hour: number, days: number[]): Promise<void> {
  if (IS_WEB) return;
  await cancelBase(MEAL_BASE);
  for (const day of days) {
    await Notifications.scheduleNotificationAsync({
      identifier: `${MEAL_BASE}-${day}`,
      content: {
        title: "Записал обед? 🥗",
        body:  "Не забудь залогировать еду в разделе «Питание»",
        sound: true,
      },
      trigger: {
        type:    Notifications.SchedulableTriggerInputTypes.WEEKLY,
        weekday: day + 1,
        hour,
        minute:  0,
      },
    });
  }
}

export async function scheduleWaterReminder(hour: number, days: number[]): Promise<void> {
  if (IS_WEB) return;
  await cancelBase(WATER_BASE);
  for (const day of days) {
    await Notifications.scheduleNotificationAsync({
      identifier: `${WATER_BASE}-${day}`,
      content: {
        title: "Не забудь про воду! 💧",
        body:  "Выпей стакан воды — твоё тело скажет спасибо!",
        sound: true,
      },
      trigger: {
        type:    Notifications.SchedulableTriggerInputTypes.WEEKLY,
        weekday: day + 1,
        hour,
        minute:  0,
      },
    });
  }
}

export async function cancelWorkoutReminder(): Promise<void> { await cancelBase(WORKOUT_BASE); }
export async function cancelMealReminder():    Promise<void> { await cancelBase(MEAL_BASE);    }
export async function cancelWaterReminder():   Promise<void> { await cancelBase(WATER_BASE);   }

// ── Weekly summary (every Sunday 20:00) ───────────────────────────────────────
const WEEKLY_SUMMARY_ID  = "sport-ai-weekly-summary";
const PROGRAM_REMINDER_ID = "sport-ai-program";

export async function scheduleWeeklySummary(enabled: boolean): Promise<void> {
  if (IS_WEB) return;
  await Notifications.cancelScheduledNotificationAsync(WEEKLY_SUMMARY_ID).catch(() => {});
  if (!enabled) return;
  await Notifications.scheduleNotificationAsync({
    identifier: WEEKLY_SUMMARY_ID,
    content: {
      title: "Итоги недели 📊",
      body:  "Открой Forge, чтобы посмотреть прогресс за неделю",
      sound: true,
    },
    trigger: {
      type:    Notifications.SchedulableTriggerInputTypes.WEEKLY,
      weekday: 1, // 1=Sun в Expo
      hour:    20,
      minute:  0,
    },
  });
}

export async function cancelWeeklySummary(): Promise<void> {
  if (IS_WEB) return;
  await Notifications.cancelScheduledNotificationAsync(WEEKLY_SUMMARY_ID).catch(() => {});
}

// ── Program reminder (daily at specified hour) ────────────────────────────────
export async function scheduleProgramReminder(hour: number): Promise<void> {
  if (IS_WEB) return;
  await Notifications.cancelScheduledNotificationAsync(PROGRAM_REMINDER_ID).catch(() => {});
  await Notifications.scheduleNotificationAsync({
    identifier: PROGRAM_REMINDER_ID,
    content: {
      title: "Не пропускай программу! 💪",
      body:  "У тебя активная программа — сохрани прогресс сегодня",
      sound: true,
    },
    trigger: {
      type:   Notifications.SchedulableTriggerInputTypes.DAILY,
      hour,
      minute: 0,
    },
  });
}

export async function cancelProgramReminder(): Promise<void> {
  if (IS_WEB) return;
  await Notifications.cancelScheduledNotificationAsync(PROGRAM_REMINDER_ID).catch(() => {});
}
