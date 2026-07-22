import { useState, useEffect, useCallback, useRef } from "react";
import {
  View, Text, TextInput, TouchableOpacity, ScrollView,
  ActivityIndicator, KeyboardAvoidingView, Platform,
} from "react-native";
import { Alert } from "../../components/ForgeAlert";
import { router, useLocalSearchParams, Stack } from "expo-router";
import { MagnifyingGlass, X, Barcode, PencilSimple, CaretRight, CalendarCheck } from "phosphor-react-native";
import { supabase } from "../../lib/supabase";
import { useSettings } from "../../lib/settings-context";
import { FOOD_DATABASE, CATEGORIES, searchLocal, getDisplayName, type FoodItem } from "../../lib/food-database";
import { searchSharedFoods, getPopularSharedFoods, upsertSharedFood } from "../../lib/shared-foods";
import { mealLabel } from "../../lib/meal-label";
import type { MealType } from "../../types/database";

type Product = {
  name: string;
  calories_100g: number;
  protein_100g: number;
  fat_100g: number;
  carbs_100g: number;
};

function offToProduct(p: Record<string, unknown>): Product | null {
  const n = p.nutriments as Record<string, number> | undefined;
  if (!n) return null;
  const name = (p.product_name_ru || p.product_name) as string | undefined;
  if (!name?.trim()) return null;
  const kcal = n["energy-kcal_100g"] ?? n["energy-kcal"] ?? (n["energy_100g"] ? Math.round(n["energy_100g"] / 4.184) : 0);
  return {
    name: name.trim(),
    calories_100g: Math.round(kcal),
    protein_100g:  Math.round((n.proteins_100g     ?? 0) * 10) / 10,
    fat_100g:      Math.round((n.fat_100g           ?? 0) * 10) / 10,
    carbs_100g:    Math.round((n.carbohydrates_100g ?? 0) * 10) / 10,
  };
}

async function fetchOFF(q: string): Promise<Product[]> {
  const url = `https://world.openfoodfacts.org/cgi/search.pl?search_terms=${encodeURIComponent(q)}&action=process&json=1&page_size=30&sort_by=unique_scans_n`;
  const res  = await fetch(url);
  if (!res.ok) return [];
  const json = await res.json() as { products?: Record<string, unknown>[] };
  return (json.products ?? []).map(offToProduct).filter((p): p is Product => p !== null && p.calories_100g > 0);
}

// ─── Divider ─────────────────────────────────────────────────────────────────
function Divider({ label, loading, S }: { label: string; loading?: boolean; S: any }) {
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 8, marginVertical: 12 }}>
      <View style={{ flex: 1, height: 1, backgroundColor: S.border }} />
      <Text style={{ fontFamily: "HankenGrotesk_500Medium", fontSize: 10, letterSpacing: 1.6, textTransform: "uppercase", color: S.muted }}>
        {label}
      </Text>
      {loading && <ActivityIndicator size="small" color={S.accent} />}
      <View style={{ flex: 1, height: 1, backgroundColor: S.border }} />
    </View>
  );
}

// ─── Food row card ────────────────────────────────────────────────────────────
function FoodRow({ item, onPress, badge, S, lang }: {
  item: Product; onPress: () => void; badge?: string; S: any; lang: "ru" | "en";
}) {
  return (
    <TouchableOpacity
      style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", backgroundColor: S.card, borderRadius: 16, borderWidth: 1, borderColor: S.border, paddingHorizontal: 14, paddingVertical: 12, marginBottom: 7 }}
      onPress={onPress}
      activeOpacity={0.8}
    >
      <View style={{ flex: 1, marginRight: 10 }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 5 }}>
          {badge && <Text style={{ fontSize: 12 }}>{badge}</Text>}
          <Text style={{ fontFamily: "HankenGrotesk_500Medium", fontSize: 14, color: S.text }} numberOfLines={2}>
            {item.name}
          </Text>
        </View>
        <Text style={{ fontFamily: "HankenGrotesk_400Regular", fontSize: 11, color: S.muted, marginTop: 3, fontVariant: ["tabular-nums"] }}>
          {lang === "ru"
            ? `Б ${item.protein_100g}г · Ж ${item.fat_100g}г · У ${item.carbs_100g}г`
            : `P ${item.protein_100g}g · F ${item.fat_100g}g · C ${item.carbs_100g}g`}
        </Text>
      </View>
      <View style={{ alignItems: "flex-end" }}>
        <Text style={{ fontFamily: "Newsreader_400Regular", fontSize: 16, color: S.accent, fontVariant: ["tabular-nums"] }}>
          {item.calories_100g}
        </Text>
        <Text style={{ fontFamily: "HankenGrotesk_400Regular", fontSize: 10, color: S.muted, marginTop: 1 }}>
          {lang === "ru" ? "ккал/100г" : "kcal/100g"}
        </Text>
      </View>
    </TouchableOpacity>
  );
}

// ─── Search tab ───────────────────────────────────────────────────────────────
function SearchTab({ mealType }: { mealType: string }) {
  const { colors: S, lang } = useSettings();
  const [query,           setQuery]           = useState("");
  const [localResults,    setLocalResults]    = useState<FoodItem[]>(FOOD_DATABASE);
  const [sharedResults,   setSharedResults]   = useState<Product[]>([]);
  const [popularShared,   setPopularShared]   = useState<Product[]>([]);
  const [offResults,      setOffResults]      = useState<Product[]>([]);
  const [sharedLoading,   setSharedLoading]   = useState(false);
  const [offLoading,      setOffLoading]      = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => { getPopularSharedFoods(10).then(setPopularShared); }, []);

  const runNetworkSearch = useCallback(async (q: string) => {
    setSharedLoading(true); setOffLoading(true);
    const [shared, off] = await Promise.allSettled([searchSharedFoods(q), fetchOFF(q)]);
    setSharedResults(shared.status === "fulfilled" ? shared.value : []);
    setOffResults(off.status === "fulfilled" ? off.value : []);
    setSharedLoading(false); setOffLoading(false);
  }, []);

  useEffect(() => {
    const filtered = searchLocal(query, lang);
    setLocalResults(selectedCategory && !query ? FOOD_DATABASE.filter((f) => f.category === selectedCategory) : filtered);
    if (timerRef.current) clearTimeout(timerRef.current);
    if (query.trim().length >= 2) {
      timerRef.current = setTimeout(() => runNetworkSearch(query), 800);
    } else {
      setSharedResults([]); setOffResults([]);
    }
  }, [query, selectedCategory, lang, runNetworkSearch]);

  function openProduct(product: Product) {
    router.push({ pathname: "/nutrition/add-food", params: { meal_type: mealType, product: JSON.stringify(product) } });
  }

  return (
    <View style={{ flex: 1 }}>
      {/* Search bar */}
      <View style={{ flexDirection: "row", alignItems: "center", paddingHorizontal: 16, marginTop: 12 }}>
        <View style={{ flex: 1, flexDirection: "row", alignItems: "center", backgroundColor: S.card, borderWidth: 1, borderColor: S.border, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 2 }}>
          <MagnifyingGlass size={17} color={S.accent} weight="light" style={{ marginRight: 8 }} />
          <TextInput
            style={{ flex: 1, paddingVertical: 11, fontFamily: "HankenGrotesk_400Regular", fontSize: 15, color: S.text }}
            placeholder={lang === "ru" ? "Название продукта..." : "Product name..."}
            placeholderTextColor={S.muted}
            value={query}
            onChangeText={setQuery}
            returnKeyType="search"
            autoFocus
          />
          {query.length > 0 && (
            <TouchableOpacity onPress={() => setQuery("")} style={{ padding: 4 }}>
              <X size={15} color={S.muted} weight="light" />
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* Category pills */}
      <View style={{ height: 44, marginTop: 10 }}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 16, gap: 7, alignItems: "center", height: 44 }}>
          <TouchableOpacity onPress={() => setSelectedCategory(null)}
            style={{ height: 30, paddingHorizontal: 14, borderRadius: 16, borderWidth: 1, borderColor: !selectedCategory ? S.accent : S.border, backgroundColor: !selectedCategory ? `${S.accent}18` : S.card, justifyContent: "center" }}>
            <Text style={{ fontFamily: "HankenGrotesk_500Medium", fontSize: 12, color: !selectedCategory ? S.accent : S.muted }}>
              {lang === "ru" ? "Все" : "All"}
            </Text>
          </TouchableOpacity>
          {CATEGORIES.map((cat) => {
            const label = lang === "en"
              ? (FOOD_DATABASE.find(f => f.category === cat)?.categoryEn ?? cat)
              : cat;
            return (
              <TouchableOpacity key={cat} onPress={() => setSelectedCategory((prev) => (prev === cat ? null : cat))}
                style={{ height: 30, paddingHorizontal: 14, borderRadius: 16, borderWidth: 1, borderColor: selectedCategory === cat ? S.accent : S.border, backgroundColor: selectedCategory === cat ? `${S.accent}18` : S.card, justifyContent: "center" }}>
                <Text style={{ fontFamily: "HankenGrotesk_500Medium", fontSize: 12, color: selectedCategory === cat ? S.accent : S.muted }}>{label}</Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {/* Results list */}
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 10, paddingBottom: 80 }} keyboardShouldPersistTaps="handled">
        {!query && popularShared.length > 0 && (
          <>
            <Text style={{ fontFamily: "HankenGrotesk_500Medium", fontSize: 10, letterSpacing: 1.8, textTransform: "uppercase", color: S.muted, marginBottom: 8 }}>
              👥 {lang === "ru" ? "Популярное" : "Popular"}
            </Text>
            {popularShared.map((item, i) => <FoodRow key={`pop-${i}`} item={item} onPress={() => openProduct(item)} S={S} lang={lang} />)}
            <View style={{ height: 1, backgroundColor: S.border, marginVertical: 12 }} />
          </>
        )}

        <Text style={{ fontFamily: "HankenGrotesk_500Medium", fontSize: 10, letterSpacing: 1.8, textTransform: "uppercase", color: S.muted, marginBottom: 8 }}>
          {query
            ? `${lang === "ru" ? "База" : "Database"} · ${localResults.length}`
            : `${selectedCategory ?? (lang === "ru" ? "Все продукты" : "All foods")} · ${localResults.length}`}
        </Text>
        {localResults.map((item, i) => {
          const product = { name: getDisplayName(item, lang), calories_100g: item.calories_100g, protein_100g: item.protein_100g, fat_100g: item.fat_100g, carbs_100g: item.carbs_100g };
          return <FoodRow key={`local-${i}`} item={product} onPress={() => openProduct(product)} S={S} lang={lang} />;
        })}

        {query.trim().length >= 2 && (
          <>
            <Divider label={lang === "ru" ? "Добавлено пользователями" : "Added by users"} loading={sharedLoading} S={S} />
            {!sharedLoading && sharedResults.length === 0 && (
              <Text style={{ fontFamily: "Newsreader_400Regular_Italic", fontSize: 13, color: S.muted, textAlign: "center", paddingVertical: 6 }}>
                {lang === "ru" ? "Пусто" : "Empty"}
              </Text>
            )}
            {sharedResults.map((item, i) => <FoodRow key={`shared-${i}`} item={item} onPress={() => openProduct(item)} badge="👥" S={S} lang={lang} />)}
          </>
        )}

        {query.trim().length >= 2 && (
          <>
            <Divider label={lang === "ru" ? "Брендовые · интернет-база" : "Branded · online"} loading={offLoading} S={S} />
            {!offLoading && offResults.length === 0 && (
              <Text style={{ fontFamily: "Newsreader_400Regular_Italic", fontSize: 13, color: S.muted, textAlign: "center", paddingVertical: 6 }}>
                {lang === "ru" ? "Ничего не найдено" : "Nothing found"}
              </Text>
            )}
            {offResults.map((item, i) => <FoodRow key={`off-${i}`} item={item} onPress={() => openProduct(item)} S={S} lang={lang} />)}
          </>
        )}

        {localResults.length === 0 && !query && (
          <Text style={{ fontFamily: "Newsreader_400Regular_Italic", fontSize: 14, color: S.muted, textAlign: "center", marginTop: 32 }}>
            {lang === "ru" ? "Выбери категорию или начни поиск" : "Select a category or start searching"}
          </Text>
        )}
      </ScrollView>
    </View>
  );
}

// ─── Meal-plan picker tab ───────────────────────────────────────────────────────
type PlanMeal = { type: string; name: string; nutrition: { calories: number; protein: number; fat: number; carbs: number } };
type PlanDay  = { day_name: string; meals: PlanMeal[] };
type PlanRowLite = { id: string; label: string; plan: { plan: PlanDay[] } };

function MealPlanTab({ mealType }: { mealType: string }) {
  const { colors: S, lang } = useSettings();
  const [rows,    setRows]    = useState<PlanRowLite[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { setLoading(false); return; }
      const { data } = await supabase
        .from("meal_plans")
        .select("id, label, plan")
        .eq("user_id", user.id)
        .order("created_at", { ascending: true });
      setRows((data ?? []) as unknown as PlanRowLite[]);
      setLoading(false);
    })();
  }, []);

  function openMeal(meal: PlanMeal) {
    const product: Product = {
      name:          meal.name,
      calories_100g: Math.round(meal.nutrition.calories),
      protein_100g:  meal.nutrition.protein,
      fat_100g:      meal.nutrition.fat,
      carbs_100g:    meal.nutrition.carbs,
    };
    router.push({ pathname: "/nutrition/add-food", params: { meal_type: mealType, product: JSON.stringify(product) } });
  }

  if (loading) {
    return <View style={{ paddingTop: 60, alignItems: "center" }}><ActivityIndicator color={S.accent} /></View>;
  }

  const groups = rows
    .map((row) => ({
      label: row.label,
      days: (row.plan?.plan ?? [])
        .map((day) => ({ day_name: day.day_name, meals: day.meals.filter((m) => m.type === mealType) }))
        .filter((day) => day.meals.length > 0),
    }))
    .filter((g) => g.days.length > 0);

  if (groups.length === 0) {
    return (
      <View style={{ paddingTop: 60, paddingHorizontal: 32, alignItems: "center" }}>
        <CalendarCheck size={40} color={S.muted} weight="light" />
        <Text style={{ fontFamily: "Newsreader_400Regular_Italic", fontSize: 14, color: S.muted, textAlign: "center", marginTop: 12 }}>
          {lang === "ru" ? "Нет сохранённых меню с этим приёмом пищи. Составь меню на неделю в разделе AI Chef." : "No saved plans with this meal type yet. Generate a weekly plan first."}
        </Text>
      </View>
    );
  }

  return (
    <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 16, paddingBottom: 80 }} keyboardShouldPersistTaps="handled">
      {groups.map((g, gi) => (
        <View key={gi} style={{ marginBottom: 16 }}>
          <Text style={{ fontFamily: "HankenGrotesk_500Medium", fontSize: 10, letterSpacing: 1.8, textTransform: "uppercase", color: S.accent, marginBottom: 8 }}>
            {g.label}
          </Text>
          {g.days.map((day, di) => (
            <View key={di} style={{ marginBottom: 10 }}>
              <Text style={{ fontFamily: "HankenGrotesk_500Medium", fontSize: 11, color: S.muted, marginBottom: 6 }}>
                {day.day_name}
              </Text>
              {day.meals.map((meal, mi) => (
                <FoodRow
                  key={mi}
                  item={{
                    name:          meal.name,
                    calories_100g: Math.round(meal.nutrition.calories),
                    protein_100g:  meal.nutrition.protein,
                    fat_100g:      meal.nutrition.fat,
                    carbs_100g:    meal.nutrition.carbs,
                  }}
                  onPress={() => openMeal(meal)}
                  badge="🍽️"
                  S={S}
                  lang={lang}
                />
              ))}
            </View>
          ))}
        </View>
      ))}
    </ScrollView>
  );
}

// ─── Manual tab ───────────────────────────────────────────────────────────────
function ManualTab({ mealType }: { mealType: string }) {
  const { colors: S, lang } = useSettings();
  const [name,     setName]     = useState("");
  const [amount,   setAmount]   = useState("100");
  const [calories, setCalories] = useState("");
  const [protein,  setProtein]  = useState("");
  const [fat,      setFat]      = useState("");
  const [carbs,    setCarbs]    = useState("");
  const [saving,   setSaving]   = useState(false);

  const canSave = name.trim().length > 0 && calories.length > 0;

  async function handleSave() {
    if (!canSave) return;
    setSaving(true);
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    const { error } = await supabase.from("food_logs").insert({
      user_id:   user.id,
      food_name: name.trim(),
      calories:  parseInt(calories),
      protein_g: protein ? parseFloat(protein) : null,
      fat_g:     fat     ? parseFloat(fat)     : null,
      carbs_g:   carbs   ? parseFloat(carbs)   : null,
      amount_g:  amount  ? parseFloat(amount)  : null,
      meal_type: mealType as MealType,
      logged_at: new Date().toISOString(),
    });
    setSaving(false);
    if (error) { Alert.alert(lang === "ru" ? "Ошибка" : "Error", error.message); return; }
    upsertSharedFood({
      name: name.trim(), calories_100g: parseInt(calories),
      protein_100g: protein ? parseFloat(protein) : 0,
      fat_100g: fat ? parseFloat(fat) : 0,
      carbs_100g: carbs ? parseFloat(carbs) : 0,
    });
    router.navigate("/(tabs)/nutrition");
  }

  const macroFields = [
    { labelRu: "Белки", labelEn: "Protein", val: protein, set: setProtein, color: S.protein },
    { labelRu: "Жиры",  labelEn: "Fat",     val: fat,     set: setFat,     color: S.fat as string },
    { labelRu: "Углев.", labelEn: "Carbs",  val: carbs,   set: setCarbs,   color: S.carbs as string },
  ];

  return (
    <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 16, paddingBottom: 80 }} keyboardShouldPersistTaps="handled">
      <View style={{ backgroundColor: S.card, borderRadius: 20, borderWidth: 1, borderColor: S.border, padding: 18, gap: 16 }}>

        {/* Name */}
        <View>
          <Text style={{ fontFamily: "HankenGrotesk_500Medium", fontSize: 11, letterSpacing: 1.4, textTransform: "uppercase", color: S.muted, marginBottom: 8 }}>
            {lang === "ru" ? "Название" : "Name"}{" "}
            <Text style={{ color: S.red }}>*</Text>
          </Text>
          <TextInput
            style={{ backgroundColor: S.card2, borderWidth: 1, borderColor: S.border, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12, fontFamily: "HankenGrotesk_400Regular", fontSize: 15, color: S.text }}
            placeholder={lang === "ru" ? "Например: Куриная грудка" : "e.g. Chicken breast"}
            placeholderTextColor={S.muted}
            value={name}
            onChangeText={setName}
            autoFocus
          />
        </View>

        {/* Amount + Calories */}
        <View style={{ flexDirection: "row", gap: 12 }}>
          <View style={{ flex: 1 }}>
            <Text style={{ fontFamily: "HankenGrotesk_500Medium", fontSize: 11, letterSpacing: 1.4, textTransform: "uppercase", color: S.muted, marginBottom: 8 }}>
              {lang === "ru" ? "Кол-во г/мл" : "Amount g/ml"}
            </Text>
            <TextInput
              style={{ backgroundColor: S.card2, borderWidth: 1, borderColor: S.border, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12, fontFamily: "HankenGrotesk_400Regular", fontSize: 15, color: S.text }}
              placeholder="100" placeholderTextColor={S.muted}
              keyboardType="decimal-pad" value={amount} onChangeText={setAmount}
            />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={{ fontFamily: "HankenGrotesk_500Medium", fontSize: 11, letterSpacing: 1.4, textTransform: "uppercase", color: S.muted, marginBottom: 8 }}>
              {lang === "ru" ? "Ккал" : "Calories"}{" "}
              <Text style={{ color: S.red }}>*</Text>
            </Text>
            <TextInput
              style={{ backgroundColor: S.card2, borderWidth: 1, borderColor: S.border, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12, fontFamily: "HankenGrotesk_400Regular", fontSize: 15, color: S.text }}
              placeholder="150" placeholderTextColor={S.muted}
              keyboardType="number-pad" value={calories} onChangeText={setCalories}
            />
          </View>
        </View>

        {/* Macros */}
        <View>
          <Text style={{ fontFamily: "HankenGrotesk_500Medium", fontSize: 11, letterSpacing: 1.4, textTransform: "uppercase", color: S.muted, marginBottom: 10 }}>
            {lang === "ru" ? "БЖУ — необязательно" : "Macros — optional"}
          </Text>
          <View style={{ flexDirection: "row", gap: 10 }}>
            {macroFields.map((f) => (
              <View key={f.labelRu} style={{ flex: 1 }}>
                <Text style={{ fontFamily: "HankenGrotesk_500Medium", fontSize: 11, color: f.color, marginBottom: 7 }}>
                  {lang === "ru" ? f.labelRu : f.labelEn}
                </Text>
                <TextInput
                  style={{ backgroundColor: S.card2, borderWidth: 1, borderColor: `${f.color}44`, borderRadius: 12, paddingVertical: 10, fontFamily: "HankenGrotesk_400Regular", fontSize: 14, color: S.text, textAlign: "center" }}
                  placeholder={lang === "ru" ? "0г" : "0g"}
                  placeholderTextColor={S.muted}
                  keyboardType="decimal-pad"
                  value={f.val}
                  onChangeText={f.set}
                />
              </View>
            ))}
          </View>
        </View>
      </View>

      <TouchableOpacity
        style={{ borderRadius: 16, height: 50, alignItems: "center", justifyContent: "center", marginTop: 14, backgroundColor: canSave && !saving ? S.accent : S.card2, borderWidth: canSave ? 0 : 1, borderColor: S.border, shadowColor: S.accent, shadowOffset: { width: 0, height: 8 }, shadowOpacity: canSave ? 0.22 : 0, shadowRadius: 20, elevation: canSave ? 4 : 0 }}
        onPress={handleSave}
        disabled={saving || !canSave}
      >
        {saving
          ? <ActivityIndicator color="#0D3A35" />
          : <Text style={{ fontFamily: "HankenGrotesk_600SemiBold", fontSize: 15, color: canSave ? "#0D3A35" : S.muted }}>
              {lang === "ru" ? `Добавить в ${mealLabel(mealType, "ru")}` : `Add to ${mealLabel(mealType, "en")}`}
            </Text>
        }
      </TouchableOpacity>
    </ScrollView>
  );
}

// ─── Main screen ──────────────────────────────────────────────────────────────
export default function AddScreen() {
  const { meal_type } = useLocalSearchParams<{ meal_type: string }>();
  const { colors: S, lang } = useSettings();
  const [tab, setTab] = useState<"search" | "plan" | "manual">("search");

  const tabs = [
    { key: "search" as const, label: lang === "ru" ? "Поиск" : "Search",   icon: <MagnifyingGlass size={15} color={tab === "search" ? "#0D3A35" : S.muted} weight="light" /> },
    { key: "plan"   as const, label: lang === "ru" ? "Меню"  : "Plan",     icon: <CalendarCheck   size={15} color={tab === "plan"   ? "#0D3A35" : S.muted} weight="light" /> },
    { key: "manual" as const, label: lang === "ru" ? "Вручную" : "Manual", icon: <PencilSimple    size={15} color={tab === "manual" ? "#0D3A35" : S.muted} weight="light" /> },
  ];

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: S.bg }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <Stack.Screen
        options={{
          title: mealLabel(meal_type ?? "", lang) || (lang === "ru" ? "Добавить еду" : "Add food"),
          headerStyle: { backgroundColor: S.bg },
          headerTintColor: S.accent,
          headerTitleStyle: { fontFamily: "HankenGrotesk_600SemiBold", color: S.text },
        }}
      />

      {/* Tab switcher */}
      <View style={{ flexDirection: "row", backgroundColor: S.card, borderBottomWidth: 1, borderColor: S.border }}>
        {tabs.map((t) => (
          <TouchableOpacity
            key={t.key}
            style={{ flex: 1, paddingVertical: 13, alignItems: "center", flexDirection: "row", justifyContent: "center", gap: 6, borderBottomWidth: 2, borderColor: tab === t.key ? S.accent : "transparent" }}
            onPress={() => setTab(t.key)}
          >
            {t.icon}
            <Text style={{ fontFamily: "HankenGrotesk_500Medium", fontSize: 13, color: tab === t.key ? S.accent : S.muted }}>
              {t.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Barcode scan button */}
      {tab !== "plan" && (
      <TouchableOpacity
        style={{ flexDirection: "row", alignItems: "center", gap: 12, marginHorizontal: 16, marginTop: 12, backgroundColor: S.card, borderRadius: 16, borderWidth: 1, borderColor: S.border, paddingHorizontal: 16, paddingVertical: 13 }}
        onPress={() => router.push({ pathname: "/nutrition/scan", params: { meal_type } })}
        activeOpacity={0.85}
      >
        <View style={{ width: 32, height: 32, borderRadius: 8, backgroundColor: `${S.accent}15`, borderWidth: 1, borderColor: `${S.accent}25`, alignItems: "center", justifyContent: "center" }}>
          <Barcode size={17} color={S.accent} weight="light" />
        </View>
        <Text style={{ fontFamily: "HankenGrotesk_500Medium", fontSize: 14, color: S.text, flex: 1 }}>
          {lang === "ru" ? "Сканировать штрих-код" : "Scan barcode"}
        </Text>
        <CaretRight size={15} color={S.muted} weight="light" />
      </TouchableOpacity>
      )}

      {tab === "search"
        ? <SearchTab mealType={meal_type ?? "snack"} />
        : tab === "plan"
        ? <MealPlanTab mealType={meal_type ?? "snack"} />
        : <ManualTab mealType={meal_type ?? "snack"} />
      }
    </KeyboardAvoidingView>
  );
}
