import { useState } from "react";
import {
  View, Text, ScrollView, TouchableOpacity, ActivityIndicator,
} from "react-native";
import { Alert } from "../components/ForgeAlert";
import { Stack } from "expo-router";
import { ForkKnife, Barbell, FileText, type Icon } from "phosphor-react-native";
import { useSettings } from "../lib/settings-context";
import { supabase } from "../lib/supabase";
import { logger } from "../lib/logger";
import { displayWorkoutTitle } from "../lib/workout-title";
let Print:   typeof import("expo-print")   | null = null;
let Sharing: typeof import("expo-sharing") | null = null;
// eslint-disable-next-line @typescript-eslint/no-require-imports -- необязательные модули, нужен синхронный require в try/catch
try { Print   = require("expo-print");   } catch {}
// eslint-disable-next-line @typescript-eslint/no-require-imports -- необязательные модули, нужен синхронный require в try/catch
try { Sharing = require("expo-sharing");  } catch {}

type PhosphorIcon = Icon;

const RANGES = [
  { key: "7d",  ru: "7 дней",    en: "7 days",   days: 7  },
  { key: "30d", ru: "30 дней",   en: "30 days",  days: 30 },
  { key: "90d", ru: "90 дней",   en: "90 days",  days: 90 },
  { key: "all", ru: "Всё время", en: "All time", days: 0  },
] as const;

type RangeKey = (typeof RANGES)[number]["key"];

function fmt(iso: string, ru: boolean) {
  return new Date(iso).toLocaleDateString(ru ? "ru-RU" : "en-US", { day: "2-digit", month: "2-digit", year: "numeric" });
}

function escapeHtml(value: unknown): string {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function nutritionHtml(rows: any[], period: string, ru: boolean): string {
  const title = ru ? "История питания" : "Nutrition History";
  const subtitle = ru ? `Период: ${period}` : `Period: ${period}`;
  const mealMap: Record<string, string> = { breakfast: ru ? "Завтрак" : "Breakfast", lunch: ru ? "Обед" : "Lunch", dinner: ru ? "Ужин" : "Dinner", snack: ru ? "Перекус" : "Snack" };
  const thead = ru
    ? ["Дата", "Приём пищи", "Продукт", "Кол-во, г", "Ккал", "Белки, г", "Жиры, г", "Углев., г"]
    : ["Date", "Meal", "Food", "Amount, g", "Kcal", "Protein", "Fat", "Carbs"];

  const rowsHtml = rows.map((r, i) => `
    <tr style="background:${i % 2 === 0 ? "#f9f9f9" : "#fff"}">
      <td>${fmt(r.logged_at, ru)}</td>
      <td>${escapeHtml(mealMap[r.meal_type] ?? r.meal_type)}</td>
      <td style="font-weight:600">${escapeHtml(r.food_name ?? "—")}</td>
      <td style="text-align:center">${r.amount_g ?? "—"}</td>
      <td style="text-align:center;font-weight:700;color:#e67e22">${r.calories ?? 0}</td>
      <td style="text-align:center;color:#2980b9">${r.protein_g ?? 0}</td>
      <td style="text-align:center;color:#8e44ad">${r.fat_g ?? 0}</td>
      <td style="text-align:center;color:#27ae60">${r.carbs_g ?? 0}</td>
    </tr>`).join("");

  const totalCal = rows.reduce((s, r) => s + (r.calories ?? 0), 0);
  const totalP   = rows.reduce((s, r) => s + (r.protein_g ?? 0), 0);
  const totalF   = rows.reduce((s, r) => s + (r.fat_g ?? 0), 0);
  const totalC   = rows.reduce((s, r) => s + (r.carbs_g ?? 0), 0);

  return baseHtml(title, subtitle, thead, rowsHtml, [
    { label: ru ? "Всего ккал" : "Total kcal", value: Math.round(totalCal), color: "#e67e22" },
    { label: ru ? "Белки, г" : "Protein, g",  value: Math.round(totalP),   color: "#2980b9" },
    { label: ru ? "Жиры, г"  : "Fat, g",      value: Math.round(totalF),   color: "#8e44ad" },
    { label: ru ? "Углев., г": "Carbs, g",     value: Math.round(totalC),   color: "#27ae60" },
  ], ru);
}

function workoutsHtml(rows: any[], period: string, ru: boolean): string {
  const title    = ru ? "История тренировок" : "Workout History";
  const subtitle = ru ? `Период: ${period}` : `Period: ${period}`;
  const thead    = ru
    ? ["Дата", "Тренировка", "Длительность, мин", "Заметки"]
    : ["Date", "Workout", "Duration, min", "Notes"];

  const rowsHtml = rows.map((r, i) => `
    <tr style="background:${i % 2 === 0 ? "#f9f9f9" : "#fff"}">
      <td>${fmt(r.started_at, ru)}</td>
      <td style="font-weight:600">${escapeHtml(displayWorkoutTitle(r.title, r.started_at, ru))}</td>
      <td style="text-align:center;font-weight:700;color:#C8F03C">${r.duration_seconds ? Math.round(r.duration_seconds / 60) : "—"}</td>
      <td style="color:#666;font-size:12px">${escapeHtml(r.notes ?? "")}</td>
    </tr>`).join("");

  const totalMin = rows.reduce((s, r) => s + (r.duration_seconds ? Math.round(r.duration_seconds / 60) : 0), 0);

  return baseHtml(title, subtitle, thead, rowsHtml, [
    { label: ru ? "Всего тренировок" : "Total workouts",  value: rows.length,  color: "#C8F03C" },
    { label: ru ? "Всего минут"      : "Total minutes",   value: totalMin,     color: "#3498db" },
  ], ru);
}

function baseHtml(
  title: string, subtitle: string,
  thead: string[], rowsHtml: string,
  totals: { label: string; value: number; color: string }[],
  ru: boolean,
): string {
  const thCells = thead.map(h => `<th>${h}</th>`).join("");
  const totalCells = totals.map(t => `
    <div style="flex:1;min-width:100px;background:#fff;border-radius:10px;padding:12px 16px;text-align:center;border:1px solid #eee">
      <div style="font-size:22px;font-weight:800;color:${t.color}">${t.value}</div>
      <div style="font-size:11px;color:#888;margin-top:4px">${t.label}</div>
    </div>`).join("");

  return `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
<style>
  * { margin:0; padding:0; box-sizing:border-box; }
  body { font-family: -apple-system, Helvetica, Arial, sans-serif; background:#f0f0f0; padding:24px; color:#1a1a1a; }
  .card { background:#fff; border-radius:16px; padding:24px; margin-bottom:20px; box-shadow:0 2px 8px rgba(0,0,0,0.08); }
  .header { display:flex; align-items:center; gap:16px; margin-bottom:8px; }
  .dot { width:14px; height:14px; border-radius:50%; background:#C8F03C; }
  h1 { font-size:24px; font-weight:800; }
  .sub { color:#888; font-size:13px; margin-bottom:20px; }
  .totals { display:flex; gap:12px; flex-wrap:wrap; margin-bottom:24px; }
  table { width:100%; border-collapse:collapse; font-size:13px; }
  th { background:#1a1a1a; color:#fff; padding:10px 12px; text-align:left; font-size:12px; font-weight:600; }
  td { padding:9px 12px; border-bottom:1px solid #f0f0f0; }
  .footer { text-align:center; color:#bbb; font-size:11px; margin-top:16px; }
</style>
</head>
<body>
  <div class="card">
    <div class="header"><div class="dot"></div><h1>${title}</h1></div>
    <div class="sub">${subtitle} · Forge · ${new Date().toLocaleDateString(ru ? "ru-RU" : "en-US")}</div>
    <div class="totals">${totalCells}</div>
    <table>
      <thead><tr>${thCells}</tr></thead>
      <tbody>${rowsHtml || `<tr><td colspan="${thead.length}" style="text-align:center;color:#aaa;padding:24px">${ru ? "Нет данных за период" : "No data for this period"}</td></tr>`}</tbody>
    </table>
  </div>
  <div class="footer">Forge · ${new Date().toLocaleString(ru ? "ru-RU" : "en-US")}</div>
</body>
</html>`;
}

async function sharePdf(html: string, filename: string, ru: boolean) {
  if (!Print) {
    Alert.alert(
      ru ? "Недоступно" : "Not available",
      ru ? "PDF экспорт работает только в полной сборке приложения" : "PDF export requires a full app build",
    );
    return;
  }
  const { uri } = await Print.printToFileAsync({ html, base64: false });
  const canShare = Sharing ? await Sharing.isAvailableAsync() : false;
  if (canShare && Sharing) {
    await Sharing.shareAsync(uri, { mimeType: "application/pdf", dialogTitle: filename, UTI: "com.adobe.pdf" });
  } else {
    await Print.printAsync({ html });
  }
}

function Card({
  Icon, title, subtitle, onPress, loading, S, ru,
}: {
  Icon: PhosphorIcon; title: string; subtitle: string;
  onPress: () => void; loading: boolean; S: any; ru: boolean;
}) {
  return (
    <View style={{ backgroundColor: S.card, borderRadius: 20, borderWidth: 1, borderColor: S.border, padding: 18, marginBottom: 12 }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 14, marginBottom: 14 }}>
        <View style={{ width: 48, height: 48, borderRadius: 16, backgroundColor: S.card2, alignItems: "center", justifyContent: "center" }}>
          <Icon size={24} color={S.accent} weight="light" />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={{ color: S.text, fontWeight: "700", fontSize: 16 }}>{title}</Text>
          <Text style={{ color: S.muted, fontSize: 13, marginTop: 2 }}>{subtitle}</Text>
        </View>
      </View>
      <TouchableOpacity
        onPress={onPress}
        disabled={loading}
        style={{
          backgroundColor: loading ? S.card2 : "#C7A86C",
          borderRadius: 16, paddingVertical: 13,
          alignItems: "center", flexDirection: "row", justifyContent: "center", gap: 8,
          borderWidth: loading ? 1 : 0, borderColor: S.border,
        }}
      >
        {loading
          ? <ActivityIndicator size="small" color={S.muted} />
          : <>
              <FileText size={16} color="#0D3A35" weight="bold" />
              <Text style={{ color: "#0D3A35", fontWeight: "800", fontSize: 15 }}>{ru ? "Экспорт PDF" : "Export PDF"}</Text>
            </>
        }
      </TouchableOpacity>
    </View>
  );
}

export default function ExportScreen() {
  const { colors: S, lang } = useSettings();
  const ru = lang === "ru";

  const [range,   setRange]   = useState<RangeKey>("30d");
  const [loading, setLoading] = useState<"nutrition" | "workout" | null>(null);

  function rangeStart(days: number): string | null {
    if (days === 0) return null;
    const d = new Date(); d.setDate(d.getDate() - days);
    return d.toISOString();
  }

  function periodLabel() {
    const r = RANGES.find(x => x.key === range)!;
    return ru ? r.ru : r.en;
  }

  async function exportNutrition() {
    setLoading("nutrition");
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const cfg  = RANGES.find(r => r.key === range)!;
      const from = rangeStart(cfg.days);
      let q = supabase
        .from("food_logs")
        .select("logged_at,meal_type,food_name,calories,protein_g,fat_g,carbs_g,amount_g")
        .eq("user_id", user.id)
        .order("logged_at", { ascending: false });
      if (from) q = q.gte("logged_at", from);

      const { data, error } = await q;
      if (error) throw error;

      const html = nutritionHtml(data ?? [], periodLabel(), ru);
      await sharePdf(html, `nutrition_${range}.pdf`, ru);
    } catch (e: any) {
      logger.warn("export", "nutrition export failed", { error: e?.message ?? String(e) });
      Alert.alert(ru ? "Ошибка" : "Error", e.message);
    } finally {
      setLoading(null);
    }
  }

  async function exportWorkouts() {
    setLoading("workout");
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const cfg  = RANGES.find(r => r.key === range)!;
      const from = rangeStart(cfg.days);
      let q = supabase
        .from("workouts")
        .select("started_at,finished_at,duration_seconds,title,notes")
        .eq("user_id", user.id)
        .order("started_at", { ascending: false });
      if (from) q = q.gte("started_at", from);

      const { data, error } = await q;
      if (error) throw error;

      const html = workoutsHtml(data ?? [], periodLabel(), ru);
      await sharePdf(html, `workouts_${range}.pdf`, ru);
    } catch (e: any) {
      logger.warn("export", "workouts export failed", { error: e?.message ?? String(e) });
      Alert.alert(ru ? "Ошибка" : "Error", e.message);
    } finally {
      setLoading(null);
    }
  }

  return (
    <ScrollView style={{ flex: 1, backgroundColor: S.bg }} contentContainerStyle={{ paddingBottom: 48 }}>
      <Stack.Screen options={{
        title:            ru ? "Экспорт данных" : "Export Data",
        headerShown:      true,
        headerStyle:      { backgroundColor: S.bg },
        headerTintColor:  S.text,
        headerTitleStyle: { fontWeight: "800" },
      }} />

      <View style={{ paddingHorizontal: 24, paddingTop: 32, paddingBottom: 24 }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
          <Text style={{ color: S.text, fontSize: 26, fontWeight: "800" }}>
            {ru ? "Экспорт данных" : "Export Data"}
          </Text>
          <FileText size={24} color={S.accent} weight="light" />
        </View>
        <Text style={{ color: S.muted, fontSize: 14, marginTop: 6, lineHeight: 20 }}>
          {ru
            ? "Выгрузи историю в PDF —\nоткрой, распечатай или отправь"
            : "Export your history as PDF —\nopen, print or share"}
        </Text>
      </View>

      <View style={{ paddingHorizontal: 16, marginBottom: 24 }}>
        <Text style={{ color: S.muted, fontSize: 11, fontWeight: "700", letterSpacing: 1, textTransform: "uppercase", marginBottom: 10 }}>
          {ru ? "Период" : "Period"}
        </Text>
        <View style={{ flexDirection: "row", gap: 8, flexWrap: "wrap" }}>
          {RANGES.map(r => (
            <TouchableOpacity
              key={r.key}
              onPress={() => setRange(r.key)}
              style={{
                paddingHorizontal: 16, paddingVertical: 10, borderRadius: 16,
                backgroundColor: range === r.key ? S.accent + "22" : S.card,
                borderWidth: 1, borderColor: range === r.key ? S.accent : S.border,
              }}
            >
              <Text style={{ color: range === r.key ? S.accent : S.text, fontWeight: "700", fontSize: 14 }}>
                {ru ? r.ru : r.en}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      <View style={{ paddingHorizontal: 16 }}>
        <Card
          Icon={ForkKnife}
          title={ru ? "История питания" : "Nutrition History"}
          subtitle={ru ? "КБЖУ, продукты, даты — красивый отчёт" : "Macros, foods, dates — formatted report"}
          onPress={exportNutrition}
          loading={loading === "nutrition"}
          S={S} ru={ru}
        />
        <Card
          Icon={Barbell}
          title={ru ? "История тренировок" : "Workout History"}
          subtitle={ru ? "Дата, длительность, название тренировки" : "Date, duration, workout name"}
          onPress={exportWorkouts}
          loading={loading === "workout"}
          S={S} ru={ru}
        />
      </View>
    </ScrollView>
  );
}
