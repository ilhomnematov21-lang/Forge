import {
  CORS_PREFLIGHT, CORS_HEADERS,
  getAuthenticatedClients, isOverDailyLimit,
  getCached, bumpCacheHit, saveToCache,
  callClaude, logUsage,
} from "../_shared/claude.ts";

const DAILY_LIMIT    = 5;
const MAX_TOKENS     = 4096;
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
  if (req.method === "OPTIONS") return CORS_PREFLIGHT;

  try {
    const auth = await getAuthenticatedClients(req);
    if (!auth) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401, headers: CORS_HEADERS });
    }
    const { user, supabaseAdmin } = auth;

    const body = await req.json() as {
      calories: number;
      goal:     string;
      lang:     string;
    };

    const calories = Number(body.calories);
    if (!Number.isFinite(calories) || calories < 800 || calories > 6000) {
      return new Response(JSON.stringify({ error: "invalid calories" }), { status: 400, headers: CORS_HEADERS });
    }

    const ALLOWED_GOALS = ["lose_weight", "gain_muscle", "maintain"];
    const ALLOWED_LANGS = ["ru", "en"];
    const goal = ALLOWED_GOALS.includes(body.goal) ? body.goal : "maintain";
    const lang = ALLOWED_LANGS.includes(body.lang) ? body.lang : "ru";

    // Проверяем кэш (до rate limit — кэш бесплатный)
    const cacheKey = mealPlanCacheKey(calories, goal, lang);
    const cached = await getCached(supabaseAdmin, cacheKey);
    if (cached) {
      bumpCacheHit(supabaseAdmin, cached.id, cached.hits);
      return new Response(JSON.stringify({ ...(cached.response as object), cached: true }), { headers: CORS_HEADERS });
    }

    // Rate limit (только для реальных вызовов Claude)
    if (await isOverDailyLimit(supabaseAdmin, user.id, "ai-meal-plan", DAILY_LIMIT)) {
      return new Response(
        JSON.stringify({ error: "Daily limit reached", limit: DAILY_LIMIT }),
        { status: 429, headers: CORS_HEADERS },
      );
    }

    // Вызываем Claude
    const prompt = buildPrompt(calories, goal, lang);
    const { data: claudeData, error: claudeError } = await callClaude({
      messages:  [{ role: "user", content: prompt }],
      maxTokens: MAX_TOKENS,
    }, "ai-meal-plan");

    if (claudeError || !claudeData) {
      return new Response(JSON.stringify({ error: claudeError ?? "AI service error" }), { status: 502, headers: CORS_HEADERS });
    }

    const text: string = (claudeData as any).content?.[0]?.text ?? "";
    const match = text.match(/\{[\s\S]*\}/);
    if (!match) {
      return new Response(JSON.stringify({ error: "Model did not return JSON" }), { status: 502, headers: CORS_HEADERS });
    }
    const result = JSON.parse(match[0]);

    // Логируем использование + сохраняем в кэш (TTL_DAYS * 24 часа)
    await Promise.all([
      logUsage(supabaseAdmin, user.id, "ai-meal-plan"),
      saveToCache(supabaseAdmin, cacheKey, "ai-meal-plan", result, CACHE_TTL_DAYS * 24),
    ]);

    return new Response(JSON.stringify(result), { headers: CORS_HEADERS });

  } catch (err: any) {
    console.error("[ai-meal-plan] error:", err);
    return new Response(JSON.stringify({ error: "Internal server error" }), { status: 500, headers: CORS_HEADERS });
  }
});
