import { createClient } from "jsr:@supabase/supabase-js@2";

const ANTHROPIC_API_KEY   = Deno.env.get("ANTHROPIC_API_KEY")!;
const SUPABASE_URL         = Deno.env.get("SUPABASE_URL")!;
const SUPABASE_SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

const MODEL       = "claude-haiku-4-5-20251001";
const MAX_TOKENS  = 4096;
const DAILY_LIMIT = 5;
const CACHE_TTL_DAYS = 7;

const DAY_NAMES_RU = ["Понедельник", "Вторник", "Среда", "Четверг", "Пятница", "Суббота", "Воскресенье"];
const DAY_NAMES_EN = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

// ─── Кэш-ключ: округляем калории до ближайших 50 для повышения hit rate ──────
// Погрешность ≤ 25 ккал — незначительно для недельного плана питания
function mealPlanCacheKey(calories: number, goal: string, lang: string): string {
  const roundedCal = Math.round(calories / 50) * 50;
  return `meal-plan:${roundedCal}:${goal}:${lang}`;
}

function buildPrompt(calories: number, goal: string, lang: string): string {
  const isRu = lang === "ru";
  const goalText: Record<string, string> = {
    lose_weight: isRu ? "похудение" : "weight loss",
    gain_muscle: isRu ? "набор мышечной массы" : "muscle gain",
    maintain:    isRu ? "поддержание формы" : "stay fit",
  };
  const dayNames = isRu ? DAY_NAMES_RU : DAY_NAMES_EN;
  const goal_label = goalText[goal] ?? (isRu ? "поддержание формы" : "stay fit");
  const p = Math.round(calories * 0.30 / 4);
  const f = Math.round(calories * 0.27 / 9);
  const c = Math.round(calories * 0.43 / 4);

  return `${isRu ? "Составь сбалансированный план питания на 7 дней" : "Create a balanced 7-day meal plan"}.
${isRu ? "Цель" : "Goal"}: ${goal_label}.
${isRu ? "Калории в день" : "Daily calories"}: ${calories} ${isRu ? "ккал" : "kcal"}.
${isRu ? "Примерное КБЖУ в день" : "Target macros per day"}: ${p}g ${isRu ? "белков" : "protein"}, ${f}g ${isRu ? "жиров" : "fat"}, ${c}g ${isRu ? "углеводов" : "carbs"}.
${isRu
  ? "Для каждого дня: 4 приёма пищи (завтрак, обед, ужин, перекус). Блюда — разнообразные. Ингредиенты без граммовок — просто список продуктов (3–5 штук)."
  : "For each day: 4 meals (breakfast, lunch, dinner, snack). Varied dishes. Ingredients without amounts — just a short list (3–5 items)."
}
${isRu ? "Названия и ингредиенты — на русском." : "Names and ingredients in English."}

${isRu ? "Отвечай ТОЛЬКО JSON, без markdown, без пояснений:" : "Reply ONLY JSON, no markdown, no explanations:"}
{
  "plan": [
    {
      "day": 1,
      "day_name": "${dayNames[0]}",
      "meals": [
        {"type": "breakfast", "name": "${isRu ? "Пример завтрака" : "Example breakfast"}", "ingredients": ["..."], "nutrition": {"calories": 400, "protein": 20, "fat": 10, "carbs": 55}},
        {"type": "lunch",     "name": "...", "ingredients": ["..."], "nutrition": {"calories": 550, "protein": 35, "fat": 15, "carbs": 60}},
        {"type": "dinner",    "name": "...", "ingredients": ["..."], "nutrition": {"calories": 500, "protein": 38, "fat": 18, "carbs": 42}},
        {"type": "snack",     "name": "...", "ingredients": ["..."], "nutrition": {"calories": 200, "protein": 10, "fat": 7,  "carbs": 25}}
      ],
      "day_total": {"calories": ${calories}, "protein": ${p}, "fat": ${f}, "carbs": ${c}}
    }
  ]
}`;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, {
      headers: {
        "Access-Control-Allow-Origin":  "*",
        "Access-Control-Allow-Headers": "Authorization, Content-Type",
        "Access-Control-Allow-Methods": "POST, OPTIONS",
      },
    });
  }

  const corsHeaders = {
    "Access-Control-Allow-Origin":  "*",
    "Access-Control-Allow-Headers": "Authorization, Content-Type",
    "Content-Type": "application/json",
  };

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401, headers: corsHeaders });
    }

    const supabaseAdmin = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY);
    const supabaseUser  = createClient(SUPABASE_URL, Deno.env.get("SUPABASE_ANON_KEY")!, {
      global: { headers: { Authorization: authHeader } },
    });

    const { data: { user }, error: authError } = await supabaseUser.auth.getUser();
    if (authError || !user) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401, headers: corsHeaders });
    }

    const body = await req.json() as {
      calories: number;
      goal:     string;
      lang:     string;
    };

    if (!body.calories || body.calories < 500 || body.calories > 10000) {
      return new Response(JSON.stringify({ error: "Invalid calories" }), { status: 400, headers: corsHeaders });
    }

    const ALLOWED_GOALS = ["lose_weight", "gain_muscle", "maintain"];
    const ALLOWED_LANGS = ["ru", "en"];
    const goal = ALLOWED_GOALS.includes(body.goal) ? body.goal : "maintain";
    const lang = ALLOWED_LANGS.includes(body.lang) ? body.lang : "ru";

    // ── 1. Проверяем кэш (до rate limit check — кэш бесплатный) ─────────────
    const cacheKey = mealPlanCacheKey(body.calories, goal, lang);
    const { data: cached } = await supabaseAdmin
      .from("ai_cache")
      .select("id, response")
      .eq("cache_key", cacheKey)
      .gt("expires_at", new Date().toISOString())
      .maybeSingle();

    if (cached) {
      // Обновляем счётчик попаданий асинхронно, не ждём
      supabaseAdmin
        .from("ai_cache")
        .update({ hits: (cached as any).hits + 1 })
        .eq("id", (cached as any).id)
        .then(() => {});
      return new Response(JSON.stringify({ ...(cached as any).response, cached: true }), { headers: corsHeaders });
    }

    // ── 2. Rate limit (только для реальных вызовов Claude) ───────────────────
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);

    const { count } = await supabaseAdmin
      .from("ai_usage")
      .select("id", { count: "exact", head: true })
      .eq("user_id", user.id)
      .eq("feature", "ai-meal-plan")
      .gte("created_at", todayStart.toISOString());

    if ((count ?? 0) >= DAILY_LIMIT) {
      return new Response(
        JSON.stringify({ error: "Daily limit reached", limit: DAILY_LIMIT }),
        { status: 429, headers: corsHeaders },
      );
    }

    // ── 3. Вызываем Claude ───────────────────────────────────────────────────
    const prompt = buildPrompt(body.calories, goal, lang);

    const claudeRes = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "x-api-key":         ANTHROPIC_API_KEY,
        "anthropic-version": "2023-06-01",
        "content-type":      "application/json",
      },
      body: JSON.stringify({
        model:      MODEL,
        max_tokens: MAX_TOKENS,
        messages:   [{ role: "user", content: prompt }],
      }),
    });

    if (!claudeRes.ok) {
      const err = await claudeRes.json().catch(() => ({}));
      return new Response(
        JSON.stringify({ error: (err as any)?.error?.message ?? `Claude HTTP ${claudeRes.status}` }),
        { status: 502, headers: corsHeaders },
      );
    }

    const claudeData = await claudeRes.json();
    const text: string = claudeData.content?.[0]?.text ?? "";

    const match = text.match(/\{[\s\S]*\}/);
    if (!match) {
      return new Response(JSON.stringify({ error: "Model did not return JSON" }), { status: 502, headers: corsHeaders });
    }

    const result = JSON.parse(match[0]);

    // ── 4. Логируем использование + сохраняем в кэш ─────────────────────────
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + CACHE_TTL_DAYS);

    await Promise.all([
      supabaseAdmin.from("ai_usage").insert({ user_id: user.id, feature: "ai-meal-plan" }),
      supabaseAdmin.from("ai_cache").upsert(
        { cache_key: cacheKey, feature: "ai-meal-plan", response: result, hits: 0, expires_at: expiresAt.toISOString() },
        { onConflict: "cache_key" },
      ),
    ]);

    return new Response(JSON.stringify(result), { headers: corsHeaders });

  } catch (err: any) {
    console.error("[ai-meal-plan] error:", err);
    return new Response(
      JSON.stringify({ error: "Internal server error" }),
      { status: 500, headers: corsHeaders },
    );
  }
});
