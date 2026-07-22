import { Platform } from "react-native";

jest.mock("expo-notifications", () => ({
  getPermissionsAsync: jest.fn(),
  requestPermissionsAsync: jest.fn(),
  cancelScheduledNotificationAsync: jest.fn(() => Promise.resolve()),
  scheduleNotificationAsync: jest.fn(() => Promise.resolve()),
  SchedulableTriggerInputTypes: { WEEKLY: "weekly", DAILY: "daily" },
}));

describe("notifications (web — all scheduling is a no-op)", () => {
  const originalOS = Platform.OS;
  let Notifications: typeof import("expo-notifications");
  let mod: typeof import("./notifications");

  beforeAll(() => {
    jest.resetModules();
    (Platform as any).OS = "web";
    // eslint-disable-next-line @typescript-eslint/no-require-imports -- нужен require после jest.resetModules() для свежего инстанса модуля
    Notifications = require("expo-notifications");
    // eslint-disable-next-line @typescript-eslint/no-require-imports -- нужен require после jest.resetModules() для свежего инстанса модуля
    mod = require("./notifications");
  });

  afterAll(() => {
    (Platform as any).OS = originalOS;
  });

  it("requestNotificationPermissions returns false without touching the native API", async () => {
    expect(await mod.requestNotificationPermissions()).toBe(false);
    expect(Notifications.getPermissionsAsync).not.toHaveBeenCalled();
  });

  it("scheduleWorkoutReminder is a no-op", async () => {
    await mod.scheduleWorkoutReminder(9, [1, 2, 3]);
    expect(Notifications.scheduleNotificationAsync).not.toHaveBeenCalled();
    expect(Notifications.cancelScheduledNotificationAsync).not.toHaveBeenCalled();
  });
});

describe("notifications (native)", () => {
  const originalOS = Platform.OS;
  let Notifications: typeof import("expo-notifications");
  let mod: typeof import("./notifications");

  beforeAll(() => {
    jest.resetModules();
    (Platform as any).OS = "ios";
    // eslint-disable-next-line @typescript-eslint/no-require-imports -- нужен require после jest.resetModules() для свежего инстанса модуля
    Notifications = require("expo-notifications");
    // eslint-disable-next-line @typescript-eslint/no-require-imports -- нужен require после jest.resetModules() для свежего инстанса модуля
    mod = require("./notifications");
  });

  afterAll(() => {
    (Platform as any).OS = originalOS;
  });

  beforeEach(() => {
    (Notifications.getPermissionsAsync as jest.Mock).mockReset();
    (Notifications.requestPermissionsAsync as jest.Mock).mockReset();
    (Notifications.cancelScheduledNotificationAsync as jest.Mock).mockClear();
    (Notifications.scheduleNotificationAsync as jest.Mock).mockClear();
  });

  it("requestNotificationPermissions short-circuits when already granted", async () => {
    (Notifications.getPermissionsAsync as jest.Mock).mockResolvedValue({ status: "granted" });
    expect(await mod.requestNotificationPermissions()).toBe(true);
    expect(Notifications.requestPermissionsAsync).not.toHaveBeenCalled();
  });

  it("requestNotificationPermissions requests when not already granted", async () => {
    (Notifications.getPermissionsAsync as jest.Mock).mockResolvedValue({ status: "undetermined" });
    (Notifications.requestPermissionsAsync as jest.Mock).mockResolvedValue({ status: "granted" });
    expect(await mod.requestNotificationPermissions()).toBe(true);
  });

  it("requestNotificationPermissions returns false when the user declines", async () => {
    (Notifications.getPermissionsAsync as jest.Mock).mockResolvedValue({ status: "undetermined" });
    (Notifications.requestPermissionsAsync as jest.Mock).mockResolvedValue({ status: "denied" });
    expect(await mod.requestNotificationPermissions()).toBe(false);
  });

  it("scheduleWorkoutReminder cancels the base + all 7 day IDs, then schedules one per requested day with weekday = JS day + 1", async () => {
    await mod.scheduleWorkoutReminder(7, [1, 3]);

    // cancelBase: 1 base + 7 day-indexed cancellations
    expect(Notifications.cancelScheduledNotificationAsync).toHaveBeenCalledTimes(8);
    expect(Notifications.cancelScheduledNotificationAsync).toHaveBeenCalledWith("sport-ai-workout");
    for (let i = 0; i < 7; i++) {
      expect(Notifications.cancelScheduledNotificationAsync).toHaveBeenCalledWith(`sport-ai-workout-${i}`);
    }

    expect(Notifications.scheduleNotificationAsync).toHaveBeenCalledTimes(2);
    expect(Notifications.scheduleNotificationAsync).toHaveBeenCalledWith(
      expect.objectContaining({
        identifier: "sport-ai-workout-1",
        trigger: expect.objectContaining({ weekday: 2, hour: 7, minute: 0 }),
      })
    );
    expect(Notifications.scheduleNotificationAsync).toHaveBeenCalledWith(
      expect.objectContaining({
        identifier: "sport-ai-workout-3",
        trigger: expect.objectContaining({ weekday: 4, hour: 7, minute: 0 }),
      })
    );
  });

  it("cancelWorkoutReminder cancels the base id and all 7 day-indexed ids", async () => {
    await mod.cancelWorkoutReminder();
    expect(Notifications.cancelScheduledNotificationAsync).toHaveBeenCalledTimes(8);
  });

  it("scheduleWeeklySummary(false) only cancels, does not schedule", async () => {
    await mod.scheduleWeeklySummary(false);
    expect(Notifications.cancelScheduledNotificationAsync).toHaveBeenCalledWith("sport-ai-weekly-summary");
    expect(Notifications.scheduleNotificationAsync).not.toHaveBeenCalled();
  });

  it("scheduleWeeklySummary(true) cancels then schedules for Sunday 20:00", async () => {
    await mod.scheduleWeeklySummary(true);
    expect(Notifications.scheduleNotificationAsync).toHaveBeenCalledWith(
      expect.objectContaining({
        identifier: "sport-ai-weekly-summary",
        trigger: expect.objectContaining({ weekday: 1, hour: 20, minute: 0 }),
      })
    );
  });

  it("scheduleProgramReminder schedules a DAILY trigger at the given hour", async () => {
    await mod.scheduleProgramReminder(6);
    expect(Notifications.scheduleNotificationAsync).toHaveBeenCalledWith(
      expect.objectContaining({
        identifier: "sport-ai-program",
        trigger: expect.objectContaining({ type: "daily", hour: 6, minute: 0 }),
      })
    );
  });
});
