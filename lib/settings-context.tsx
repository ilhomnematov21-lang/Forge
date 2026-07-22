import { createContext, useContext, useState, useEffect, ReactNode } from "react";
import { Platform } from "react-native";
import * as SecureStore from "expo-secure-store";
import { translate, type Lang, type TKey } from "./translations";

async function getItem(key: string): Promise<string | null> {
  if (Platform.OS === "web") return localStorage.getItem(key);
  return SecureStore.getItemAsync(key);
}
function setItem(key: string, value: string): void {
  if (Platform.OS === "web") { localStorage.setItem(key, value); return; }
  SecureStore.setItemAsync(key, value);
}
export type { Lang, TKey };

export type Theme = "dark" | "light";

// ─── Цветовые палитры (Forge design system) ───────────────────────────────────
export const DARK_COLORS = {
  // Core backgrounds
  bg:       "#0D3A35",
  card:     "#123F3A",
  card2:    "#16504A",
  border:   "rgba(177,183,171,0.1)",
  // Text
  text:     "#E9EBE4",
  textSub:  "#B1B7AB",
  muted:    "rgba(177,183,171,0.45)",
  // Accent (brass / gold)
  accent:   "#C7A86C",
  cyan:     "#C7A86C",
  // Secondary colors
  orange:   "#f97316",
  blue:     "#5BA8FF",
  green:    "#22c55e",
  yellow:   "#FFB454",
  red:      "#f43f5e",
  water:    "#38bdf8",
  // Macro bar colors (Forge)
  protein:  "#C7A86C",
  carbs:    "rgba(199,168,108,0.58)",
  fat:      "rgba(177,183,171,0.5)",
  // Tab bar
  tabBg:    "#0B312D",
  tabBorder:"rgba(177,183,171,0.1)",
};

export const LIGHT_COLORS = {
  // Core backgrounds (warm parchment / dawn palette)
  bg:       "#EDE5CB",
  card:     "#F8F3E4",
  card2:    "#E8DDB8",
  border:   "rgba(120,84,20,0.25)",
  // Text — near-black warm, maximum readability
  text:     "#120800",
  textSub:  "#3D1F00",
  muted:    "#7A5218",
  // Accent — deep rich brass
  accent:   "#7A4E10",
  cyan:     "#7A4E10",
  // Secondary colors
  orange:   "#b83b0a",
  blue:     "#1d4ed8",
  green:    "#166534",
  yellow:   "#92400e",
  red:      "#9f1239",
  water:    "#0c4a6e",
  // Macro bar colors
  protein:  "#7A4E10",
  carbs:    "rgba(120,78,16,0.65)",
  fat:      "rgba(90,54,8,0.5)",
  // Tab bar
  tabBg:    "#F8F3E4",
  tabBorder:"rgba(120,84,20,0.25)",
};

export const THEME_COLORS: Record<Theme, typeof DARK_COLORS> = {
  dark:  DARK_COLORS,
  light: LIGHT_COLORS,
};

export type Colors = typeof DARK_COLORS;

// ─── Контекст ─────────────────────────────────────────────────────────────────
interface SettingsCtx {
  theme:                  Theme;
  lang:                   Lang;
  colors:                 Colors;
  workoutSync:            boolean;
  notificationsEnabled:   boolean;
  workoutReminderHour:    number;
  mealReminderHour:       number;
  anthropicKey:           string;
  waterReminderEnabled:   boolean;
  waterReminderHour:      number;
  mealNotifEnabled:       boolean;
  workoutDays:            number[];
  mealDays:               number[];
  waterDays:              number[];
  setTheme:               (t: Theme)   => void;
  setLang:                (l: Lang)    => void;
  setWorkoutSync:         (v: boolean) => void;
  setNotificationsEnabled:(v: boolean) => void;
  setWorkoutReminderHour: (h: number)  => void;
  setMealReminderHour:    (h: number)  => void;
  setAnthropicKey:        (k: string)  => void;
  setWaterReminderEnabled:(v: boolean) => void;
  setWaterReminderHour:   (h: number)  => void;
  setMealNotifEnabled:    (v: boolean) => void;
  setWorkoutDays:         (d: number[]) => void;
  setMealDays:            (d: number[]) => void;
  setWaterDays:           (d: number[]) => void;
  t:                      (key: TKey)  => string;
}

const SettingsContext = createContext<SettingsCtx>({
  theme:                  "dark",
  lang:                   "ru",
  colors:                 DARK_COLORS,
  workoutSync:            true,
  notificationsEnabled:   false,
  workoutReminderHour:    18,
  mealReminderHour:       12,
  anthropicKey:           "",
  waterReminderEnabled:   false,
  waterReminderHour:      9,
  mealNotifEnabled:       false,
  workoutDays:            [1, 2, 3, 4, 5],
  mealDays:               [0, 1, 2, 3, 4, 5, 6],
  waterDays:              [0, 1, 2, 3, 4, 5, 6],
  setTheme:               () => {},
  setLang:                () => {},
  setWorkoutSync:         () => {},
  setNotificationsEnabled:() => {},
  setWorkoutReminderHour: () => {},
  setMealReminderHour:    () => {},
  setAnthropicKey:        () => {},
  setWaterReminderEnabled:() => {},
  setWaterReminderHour:   () => {},
  setMealNotifEnabled:    () => {},
  setWorkoutDays:         () => {},
  setMealDays:            () => {},
  setWaterDays:           () => {},
  t:                      (key) => key,
});

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [theme,               setThemeState]               = useState<Theme>("dark");
  const [lang,                setLangState]                = useState<Lang>("ru");
  const [workoutSync,         setWorkoutSyncState]         = useState(true);
  const [notificationsEnabled,setNotificationsEnabledState]= useState(false);
  const [workoutReminderHour, setWorkoutReminderHourState] = useState(18);
  const [mealReminderHour,    setMealReminderHourState]    = useState(12);
  const [anthropicKey,        setAnthropicKeyState]        = useState("");
  const [waterReminderEnabled,setWaterReminderEnabledState]= useState(false);
  const [waterReminderHour,   setWaterReminderHourState]   = useState(9);
  const [mealNotifEnabled,    setMealNotifEnabledState]    = useState(false);
  const [workoutDays,         setWorkoutDaysState]         = useState<number[]>([1, 2, 3, 4, 5]);
  const [mealDays,            setMealDaysState]            = useState<number[]>([0, 1, 2, 3, 4, 5, 6]);
  const [waterDays,           setWaterDaysState]           = useState<number[]>([0, 1, 2, 3, 4, 5, 6]);

  function parseDays(raw: string | null, fallback: number[]): number[] {
    if (!raw) return fallback;
    const parsed = raw.split(",").map(Number).filter(n => n >= 0 && n <= 6);
    return parsed.length > 0 ? parsed : fallback;
  }

  useEffect(() => {
    (async () => {
      const [savedTheme, savedLang, savedSync, savedNotif, savedWorkHour, savedMealHour, savedKey, savedWaterNotif, savedWaterHour, savedMealNotif, savedWorkDays, savedMealDays, savedWaterDays] = await Promise.all([
        getItem("app_theme"),
        getItem("app_lang"),
        getItem("workout_sync"),
        getItem("notif_enabled"),
        getItem("notif_workout_hour"),
        getItem("notif_meal_hour"),
        getItem("anthropic_key"),
        getItem("water_notif_enabled"),
        getItem("water_notif_hour"),
        getItem("meal_notif_enabled"),
        getItem("notif_workout_days"),
        getItem("notif_meal_days"),
        getItem("notif_water_days"),
      ]);
      if (savedTheme && savedTheme in THEME_COLORS) setThemeState(savedTheme as Theme);
      if (savedLang     === "ru"    || savedLang  === "en")   setLangState(savedLang);
      if (savedSync     === "false")                          setWorkoutSyncState(false);
      if (savedNotif    === "true")                           setNotificationsEnabledState(true);
      if (savedWorkHour) {
        const h = parseInt(savedWorkHour);
        if (!isNaN(h) && h >= 0 && h <= 23) setWorkoutReminderHourState(h);
      }
      if (savedMealHour) {
        const h = parseInt(savedMealHour);
        if (!isNaN(h) && h <= 23) setMealReminderHourState(h);
      }
      if (savedKey) setAnthropicKeyState(savedKey);
      if (savedWaterNotif === "true") setWaterReminderEnabledState(true);
      if (savedWaterHour) {
        const h = parseInt(savedWaterHour);
        if (!isNaN(h) && h >= 0 && h <= 23) setWaterReminderHourState(h);
      }
      if (savedMealNotif === "true") setMealNotifEnabledState(true);
      else if (savedMealNotif === null && savedNotif === "true") setMealNotifEnabledState(true);
      setWorkoutDaysState(parseDays(savedWorkDays, [1, 2, 3, 4, 5]));
      setMealDaysState(parseDays(savedMealDays, [0, 1, 2, 3, 4, 5, 6]));
      setWaterDaysState(parseDays(savedWaterDays, [0, 1, 2, 3, 4, 5, 6]));
    })();
  }, []);

  function setTheme(t: Theme) {
    setThemeState(t);
    setItem("app_theme", t);
  }

  function setLang(l: Lang) {
    setLangState(l);
    setItem("app_lang", l);
  }

  function setWorkoutSync(v: boolean) {
    setWorkoutSyncState(v);
    setItem("workout_sync", String(v));
  }

  function setNotificationsEnabled(v: boolean) {
    setNotificationsEnabledState(v);
    setItem("notif_enabled", String(v));
  }

  function setWorkoutReminderHour(h: number) {
    setWorkoutReminderHourState(h);
    setItem("notif_workout_hour", String(h));
  }

  function setMealReminderHour(h: number) {
    setMealReminderHourState(h);
    setItem("notif_meal_hour", String(h));
  }

  function setAnthropicKey(k: string) {
    setAnthropicKeyState(k);
    setItem("anthropic_key", k);
  }

  function setWaterReminderEnabled(v: boolean) {
    setWaterReminderEnabledState(v);
    setItem("water_notif_enabled", String(v));
  }

  function setWaterReminderHour(h: number) {
    setWaterReminderHourState(h);
    setItem("water_notif_hour", String(h));
  }

  function setMealNotifEnabled(v: boolean) {
    setMealNotifEnabledState(v);
    setItem("meal_notif_enabled", String(v));
  }

  function setWorkoutDays(d: number[]) {
    setWorkoutDaysState(d);
    setItem("notif_workout_days", d.join(","));
  }

  function setMealDays(d: number[]) {
    setMealDaysState(d);
    setItem("notif_meal_days", d.join(","));
  }

  function setWaterDays(d: number[]) {
    setWaterDaysState(d);
    setItem("notif_water_days", d.join(","));
  }

  const colors = THEME_COLORS[theme] ?? DARK_COLORS;
  const t = (key: TKey) => translate(lang, key);

  return (
    <SettingsContext.Provider value={{
      theme, lang, colors, workoutSync,
      notificationsEnabled, workoutReminderHour, mealReminderHour, anthropicKey,
      waterReminderEnabled, waterReminderHour, mealNotifEnabled,
      workoutDays, mealDays, waterDays,
      setTheme, setLang, setWorkoutSync,
      setNotificationsEnabled, setWorkoutReminderHour, setMealReminderHour, setAnthropicKey,
      setWaterReminderEnabled, setWaterReminderHour, setMealNotifEnabled,
      setWorkoutDays, setMealDays, setWaterDays,
      t,
    }}>
      {children}
    </SettingsContext.Provider>
  );
}

export function useSettings() {
  return useContext(SettingsContext);
}
