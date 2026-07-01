import { supabase } from "./supabase";

export type ForgeEvent =
  | "app_open"
  | "onboarding_done"
  | "first_food_log"
  | "first_workout"
  | "food_log"
  | "workout_done"
  | "ai_chef_used";

// Fire-and-forget: не блокируем UI, не падаем при ошибке сети
export async function track(event: ForgeEvent, meta?: Record<string, unknown>) {
  try {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    await (supabase.from("analytics_events") as any).insert({ user_id: user.id, event, meta });
  } catch {
    // аналитика не должна ломать продукт
  }
}
