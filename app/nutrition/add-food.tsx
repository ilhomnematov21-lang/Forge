import { useState } from "react";
import {
  View, Text, TextInput, TouchableOpacity,
  ScrollView, Alert, ActivityIndicator,
} from "react-native";
import { router, useLocalSearchParams, Stack } from "expo-router";
import { supabase } from "../../lib/supabase";
import { track } from "../../lib/track";
import { upsertSharedFood } from "../../lib/shared-foods";
import { useSettings } from "../../lib/settings-context";
import { mealLabel } from "../../lib/meal-label";
import type { MealType } from "../../types/database";

type ProductData = {
  name: string;
  calories_100g: number;
  protein_100g: number;
  fat_100g: number;
  carbs_100g: number;
};

export default function AddFoodScreen() {
  const { colors: S, lang } = useSettings();
  const ru = lang === "ru";
  const { meal_type, product: productJson } = useLocalSearchParams<{ meal_type: string; product: string }>();
  const product: ProductData = JSON.parse(productJson ?? "{}");

  const [amount, setAmount] = useState("100");
  const [saving, setSaving] = useState(false);

  const grams    = parseFloat(amount) || 0;
  const factor   = grams / 100;
  const calories = Math.round(product.calories_100g * factor);
  const protein  = Math.round(product.protein_100g  * factor * 10) / 10;
  const fat      = Math.round(product.fat_100g      * factor * 10) / 10;
  const carbs    = Math.round(product.carbs_100g    * factor * 10) / 10;

  async function handleSave() {
    if (!grams || grams <= 0) return;
    setSaving(true);
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const { error } = await supabase.from("food_logs").insert({
      user_id: user.id,
      food_name: product.name,
      calories,
      protein_g: protein,
      fat_g: fat,
      carbs_g: carbs,
      amount_g: grams,
      meal_type: meal_type as MealType,
      logged_at: new Date().toISOString(),
    });

    setSaving(false);
    if (error) {
      Alert.alert("Ошибка", error.message);
    } else {
      upsertSharedFood({
        name:          product.name,
        calories_100g: product.calories_100g,
        protein_100g:  product.protein_100g,
        fat_100g:      product.fat_100g,
        carbs_100g:    product.carbs_100g,
      });
      track("food_log", { meal_type: meal_type as string });
      router.navigate("/(tabs)/nutrition");
    }
  }

  const macros = [
    { label: ru ? "Калории" : "Calories", value: `${calories}`, unit: ru ? "ккал" : "kcal", color: S.orange },
    { label: ru ? "Белки"    : "Protein",  value: `${protein}`,  unit: "g", color: S.protein },
    { label: ru ? "Жиры"     : "Fat",      value: `${fat}`,      unit: "g", color: S.fat },
    { label: ru ? "Углеводы" : "Carbs",    value: `${carbs}`,    unit: "g", color: S.carbs },
  ];

  return (
    <>
      <Stack.Screen options={{ title: ru ? "Добавить продукт" : "Add Food" }} />
      <ScrollView style={{ flex: 1, backgroundColor: S.bg }} contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>

        {/* Product name */}
        <View style={{ backgroundColor: S.card, borderRadius: 16, borderWidth: 1, borderColor: S.border, padding: 16, marginBottom: 12 }}>
          <Text style={{ color: S.muted, fontSize: 12 }}>{mealLabel(meal_type as any, lang)}</Text>
          <Text style={{ color: S.text, fontSize: 18, fontWeight: "700", marginTop: 4 }}>{product.name}</Text>
        </View>

        {/* Amount */}
        <View style={{ backgroundColor: S.card, borderRadius: 16, borderWidth: 1, borderColor: S.border, padding: 16, marginBottom: 12 }}>
          <Text style={{ color: S.text, fontWeight: "600", marginBottom: 10 }}>{ru ? "Количество" : "Amount"}</Text>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
            <TextInput
              style={{ flex: 1, backgroundColor: S.card2, borderWidth: 1, borderColor: S.border, borderRadius: 12, paddingHorizontal: 16, paddingVertical: 12, fontSize: 20, fontWeight: "700", textAlign: "center", color: S.text, fontVariant: ["tabular-nums"] }}
              keyboardType="decimal-pad"
              value={amount}
              onChangeText={setAmount}
            />
            <Text style={{ color: S.textSub, fontWeight: "500", fontSize: 15 }}>{ru ? "грамм" : "grams"}</Text>
          </View>
        </View>

        {/* Nutrients */}
        <View style={{ backgroundColor: S.card, borderRadius: 16, borderWidth: 1, borderColor: S.border, padding: 16, marginBottom: 16 }}>
          <Text style={{ color: S.text, fontWeight: "600", marginBottom: 12 }}>
            {ru ? "Пищевая ценность" : "Nutrition facts"} · {grams > 0 ? `${grams}${ru ? "г" : "g"}` : "—"}
          </Text>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
            {macros.map((m) => (
              <View key={m.label} style={{ width: "47%", backgroundColor: m.color + "18", borderRadius: 12, borderWidth: 1, borderColor: m.color + "44", padding: 12, alignItems: "center" }}>
                <Text style={{ color: m.color, fontSize: 22, fontWeight: "700", fontVariant: ["tabular-nums"] }}>{m.value}</Text>
                <Text style={{ color: S.muted, fontSize: 11, marginTop: 2 }}>{m.unit}</Text>
                <Text style={{ color: S.textSub, fontSize: 11, marginTop: 2 }}>{m.label}</Text>
              </View>
            ))}
          </View>
          <Text style={{ color: S.muted, fontSize: 11, marginTop: 12, textAlign: "center" }}>
            {ru
              ? `На 100г: ${product.calories_100g} ккал · Б ${product.protein_100g}г · Ж ${product.fat_100g}г · У ${product.carbs_100g}г`
              : `Per 100g: ${product.calories_100g} kcal · P ${product.protein_100g}g · F ${product.fat_100g}g · C ${product.carbs_100g}g`}
          </Text>
        </View>

        <TouchableOpacity
          style={{ backgroundColor: grams > 0 ? "#C7A86C" : S.card2, borderRadius: 16, paddingVertical: 16, alignItems: "center", borderWidth: grams > 0 ? 0 : 1, borderColor: S.border }}
          onPress={handleSave}
          disabled={saving || grams <= 0}
        >
          {saving
            ? <ActivityIndicator color="#0D3A35" />
            : <Text style={{ fontWeight: "800", fontSize: 15, color: grams > 0 ? "#0D3A35" : S.muted }}>
                {ru ? `Добавить в ${mealLabel(meal_type as any, "ru")}` : `Add to ${mealLabel(meal_type as any, "en")}`}
              </Text>
          }
        </TouchableOpacity>

      </ScrollView>
    </>
  );
}
