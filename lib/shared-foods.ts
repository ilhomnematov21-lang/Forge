import { supabase } from "./supabase";
import type { SharedFood } from "../types/database";

export type ProductData = {
  name: string;
  calories_100g: number;
  protein_100g: number;
  fat_100g: number;
  carbs_100g: number;
};

// Добавляет продукт в общую базу или увеличивает счётчик использований
export async function upsertSharedFood(product: ProductData) {
  try {
    // Ищем по имени (без учёта регистра)
    const { data: existing } = await (supabase.from("shared_foods") as any)
      .select("id, use_count")
      .ilike("name", product.name.trim())
      .maybeSingle() as { data: { id: string; use_count: number } | null };

    if (existing) {
      await (supabase.from("shared_foods") as any)
        .update({ use_count: existing.use_count + 1 })
        .eq("id", existing.id);
    } else {
      const { data: { user } } = await supabase.auth.getUser();
      await (supabase.from("shared_foods") as any).insert({
        name:          product.name.trim(),
        calories_100g: product.calories_100g,
        protein_100g:  product.protein_100g,
        fat_100g:      product.fat_100g,
        carbs_100g:    product.carbs_100g,
        added_by:      user?.id ?? null,
        use_count:     1,
      });
    }
  } catch {
    // не критично — молча игнорируем
  }
}

// Ищет продукты в общей базе
export async function searchSharedFoods(query: string): Promise<ProductData[]> {
  const { data } = await (supabase.from("shared_foods") as any)
    .select("name, calories_100g, protein_100g, fat_100g, carbs_100g")
    .ilike("name", `%${query.trim()}%`)
    .order("use_count", { ascending: false })
    .limit(25) as { data: SharedFood[] | null };

  return (data ?? []).map((r) => ({
    name:          r.name,
    calories_100g: r.calories_100g,
    protein_100g:  r.protein_100g  ?? 0,
    fat_100g:      r.fat_100g      ?? 0,
    carbs_100g:    r.carbs_100g    ?? 0,
  }));
}

// Возвращает самые популярные продукты (для главного экрана поиска)
export async function getPopularSharedFoods(limit = 15): Promise<ProductData[]> {
  const { data } = await (supabase.from("shared_foods") as any)
    .select("name, calories_100g, protein_100g, fat_100g, carbs_100g")
    .order("use_count", { ascending: false })
    .limit(limit) as { data: SharedFood[] | null };

  return (data ?? []).map((r) => ({
    name:          r.name,
    calories_100g: r.calories_100g,
    protein_100g:  r.protein_100g  ?? 0,
    fat_100g:      r.fat_100g      ?? 0,
    carbs_100g:    r.carbs_100g    ?? 0,
  }));
}
