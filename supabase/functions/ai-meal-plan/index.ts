import {
  CORS_PREFLIGHT, CORS_HEADERS,
  getAuthenticatedClients, reserveUsageSlot, releaseUsageSlot,
  getCached, bumpCacheHit, saveToCache,
  callLLM, streamedJsonResponse,
} from "../_shared/llm.ts";

const DAILY_LIMIT    = 5;
const MAX_TOKENS     = 7168;
const CACHE_TTL_DAYS = 7;

const DAY_NAMES_RU = ["Понедельник", "Вторник", "Среда", "Четверг", "Пятница", "Суббота", "Воскресенье"];
const DAY_NAMES_EN = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

type Macros = { calories: number; protein: number; fat: number; carbs: number };

// ─── Кэш-ключ: округляем калории до ближайших 50 для повышения hit rate ──────
// Погрешность ≤ 25 ккал — незначительно для недельного плана питания
function mealPlanCacheKey(calories: number, goal: string, lang: string): string {
  const roundedCal = Math.round(calories / 50) * 50;
  return `meal-plan:${roundedCal}:${goal}:${lang}`;
}

const ALLOWED_MEAL_TYPES = ["breakfast", "lunch", "dinner", "snack"];

// day_total/meal_target приходят от клиента и подставляются прямо в промпт —
// без валидации это открывает prompt injection (нечисловая строка вместо
// калорий) и просто мусорные/экстремальные значения, ломающие модель.
// Зеркалит паттерн, уже используемый для calories/goal/lang ниже.
function sanitizeMacros(raw: unknown): Macros | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  const calories = Number(r.calories);
  const protein  = Number(r.protein);
  const fat      = Number(r.fat);
  const carbs    = Number(r.carbs);
  if (![calories, protein, fat, carbs].every(Number.isFinite)) return null;
  return {
    calories: Math.min(Math.max(calories, 0), 4000),
    protein:  Math.min(Math.max(protein, 0), 400),
    fat:      Math.min(Math.max(fat, 0), 400),
    carbs:    Math.min(Math.max(carbs, 0), 600),
  };
}

function goalLabel(goal: string, isRu: boolean): string {
  const goalText: Record<string, string> = {
    lose_weight: isRu ? "похудение" : "weight loss",
    gain_muscle: isRu ? "набор мышечной массы" : "muscle gain",
    maintain:    isRu ? "поддержание формы" : "stay fit",
  };
  return goalText[goal] ?? (isRu ? "поддержание формы" : "stay fit");
}

function buildPrompt(calories: number, goal: string, lang: string): string {
  const isRu = lang === "ru";
  const dayNames = isRu ? DAY_NAMES_RU : DAY_NAMES_EN;
  const goal_label = goalLabel(goal, isRu);
  const p = Math.round(calories * 0.30 / 4);
  const f = Math.round(calories * 0.27 / 9);
  const c = Math.round(calories * 0.43 / 4);

  return `${isRu ? "Составь сбалансированный план питания на 7 дней" : "Create a balanced 7-day meal plan"}.
${isRu ? "Цель" : "Goal"}: ${goal_label}.
${isRu ? "Калории в день" : "Daily calories"}: ${calories} ${isRu ? "ккал" : "kcal"}.
${isRu ? "Примерное КБЖУ в день" : "Target macros per day"}: ${p}g ${isRu ? "белков" : "protein"}, ${f}g ${isRu ? "жиров" : "fat"}, ${c}g ${isRu ? "углеводов" : "carbs"}.
${isRu
  ? "Для каждого дня: 4 приёма пищи (завтрак, обед, ужин, перекус). Блюда — разнообразные. Ингредиенты без граммовок — просто список продуктов (3–5 штук). Для каждого блюда — краткие шаги приготовления (2–4 шага)."
  : "For each day: 4 meals (breakfast, lunch, dinner, snack). Varied dishes. Ingredients without amounts — just a short list (3–5 items). For each meal — short prep steps (2–4 steps)."
}
${isRu ? "Названия, ингредиенты и шаги — на русском." : "Names, ingredients and steps in English."}

${isRu ? "Отвечай ТОЛЬКО JSON, без markdown, без пояснений:" : "Reply ONLY JSON, no markdown, no explanations:"}
{
  "plan": [
    {
      "day": 1,
      "day_name": "${dayNames[0]}",
      "meals": [
        {"type": "breakfast", "name": "${isRu ? "Пример завтрака" : "Example breakfast"}", "ingredients": ["..."], "steps": ["...", "..."], "nutrition": {"calories": 400, "protein": 20, "fat": 10, "carbs": 55}},
        {"type": "lunch",     "name": "...", "ingredients": ["..."], "steps": ["...", "..."], "nutrition": {"calories": 550, "protein": 35, "fat": 15, "carbs": 60}},
        {"type": "dinner",    "name": "...", "ingredients": ["..."], "steps": ["...", "..."], "nutrition": {"calories": 500, "protein": 38, "fat": 18, "carbs": 42}},
        {"type": "snack",     "name": "...", "ingredients": ["..."], "steps": ["...", "..."], "nutrition": {"calories": 200, "protein": 10, "fat": 7,  "carbs": 25}}
      ],
      "day_total": {"calories": ${calories}, "protein": ${p}, "fat": ${f}, "carbs": ${c}}
    }
  ]
}`;
}

function buildRegenerateDayPrompt(goal: string, lang: string, dayTotal: Macros): string {
  const isRu = lang === "ru";
  const goal_label = goalLabel(goal, isRu);

  return `${isRu ? "Составь новый набор блюд на один день питания, отличный от предыдущего" : "Create a new set of meals for one day, different from before"}.
${isRu ? "Цель" : "Goal"}: ${goal_label}.
${isRu ? "4 приёма пищи (завтрак, обед, ужин, перекус), суммарно должны давать примерно" : "4 meals (breakfast, lunch, dinner, snack), should sum to approximately"}: ${dayTotal.calories} ${isRu ? "ккал" : "kcal"}, ${dayTotal.protein}g ${isRu ? "белков" : "protein"}, ${dayTotal.fat}g ${isRu ? "жиров" : "fat"}, ${dayTotal.carbs}g ${isRu ? "углеводов" : "carbs"}.
${isRu
  ? "Блюда — разнообразные, не повторяющиеся. Ингредиенты без граммовок — просто список продуктов (3–5 штук). Для каждого блюда — краткие шаги приготовления (2–4 шага)."
  : "Varied, non-repeating dishes. Ingredients without amounts — just a short list (3–5 items). For each meal — short prep steps (2–4 steps)."
}
${isRu ? "Названия, ингредиенты и шаги — на русском." : "Names, ingredients and steps in English."}

${isRu ? "Отвечай ТОЛЬКО JSON, без markdown, без пояснений:" : "Reply ONLY JSON, no markdown, no explanations:"}
{
  "meals": [
    {"type": "breakfast", "name": "...", "ingredients": ["..."], "steps": ["...", "..."], "nutrition": {"calories": 0, "protein": 0, "fat": 0, "carbs": 0}},
    {"type": "lunch",     "name": "...", "ingredients": ["..."], "steps": ["...", "..."], "nutrition": {"calories": 0, "protein": 0, "fat": 0, "carbs": 0}},
    {"type": "dinner",    "name": "...", "ingredients": ["..."], "steps": ["...", "..."], "nutrition": {"calories": 0, "protein": 0, "fat": 0, "carbs": 0}},
    {"type": "snack",     "name": "...", "ingredients": ["..."], "steps": ["...", "..."], "nutrition": {"calories": 0, "protein": 0, "fat": 0, "carbs": 0}}
  ],
  "day_total": {"calories": ${dayTotal.calories}, "protein": ${dayTotal.protein}, "fat": ${dayTotal.fat}, "carbs": ${dayTotal.carbs}}
}`;
}

function buildRegenerateMealPrompt(goal: string, lang: string, mealType: string, target: Macros): string {
  const isRu = lang === "ru";
  const goal_label = goalLabel(goal, isRu);

  return `${isRu ? "Придумай одно новое блюдо взамен предыдущего, отличное от него" : "Create one new meal to replace the previous one, different from it"}.
${isRu ? "Тип приёма пищи" : "Meal type"}: ${mealType}.
${isRu ? "Цель" : "Goal"}: ${goal_label}.
${isRu ? "Примерное КБЖУ" : "Target macros"}: ${target.calories} ${isRu ? "ккал" : "kcal"}, ${target.protein}g ${isRu ? "белков" : "protein"}, ${target.fat}g ${isRu ? "жиров" : "fat"}, ${target.carbs}g ${isRu ? "углеводов" : "carbs"}.
${isRu ? "Ингредиенты без граммовок — просто список продуктов (3–5 штук). Добавь краткие шаги приготовления (2–4 шага)." : "Ingredients without amounts — just a short list (3–5 items). Add short prep steps (2–4 steps)."}
${isRu ? "Название, ингредиенты и шаги — на русском." : "Name, ingredients and steps in English."}

${isRu ? "Отвечай ТОЛЬКО JSON, без markdown, без пояснений:" : "Reply ONLY JSON, no markdown, no explanations:"}
{"type": "${mealType}", "name": "...", "ingredients": ["..."], "steps": ["...", "..."], "nutrition": {"calories": ${target.calories}, "protein": ${target.protein}, "fat": ${target.fat}, "carbs": ${target.carbs}}}`;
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
      action?:      "generate" | "regenerate_day" | "regenerate_meal";
      calories:     number;
      goal:         string;
      lang:         string;
      day_total?:   Macros;
      meal_type?:   string;
      meal_target?: Macros;
    };

    const calories = Number(body.calories);
    if (!Number.isFinite(calories) || calories < 800 || calories > 6000) {
      return new Response(JSON.stringify({ error: "invalid calories" }), { status: 400, headers: CORS_HEADERS });
    }

    const ALLOWED_GOALS = ["lose_weight", "gain_muscle", "maintain"];
    const ALLOWED_LANGS = ["ru", "en"];
    const goal   = ALLOWED_GOALS.includes(body.goal) ? body.goal : "maintain";
    const lang   = ALLOWED_LANGS.includes(body.lang) ? body.lang : "ru";
    const action = body.action ?? "generate";

    // ─── Регенерация дня/приёма пищи — персонализировано, без кэша ────────────
    if (action === "regenerate_day" || action === "regenerate_meal") {
      const reservation = await reserveUsageSlot(supabaseAdmin, user.id, "ai-meal-plan", DAILY_LIMIT);
      if (!reservation.allowed) {
        return new Response(
          JSON.stringify({ error: "Daily limit reached", limit: DAILY_LIMIT }),
          { status: 429, headers: CORS_HEADERS },
        );
      }

      let prompt: string;
      if (action === "regenerate_day") {
        const dayTotal = sanitizeMacros(body.day_total);
        if (!dayTotal) {
          return new Response(JSON.stringify({ error: "invalid day_total" }), { status: 400, headers: CORS_HEADERS });
        }
        prompt = buildRegenerateDayPrompt(goal, lang, dayTotal);
      } else {
        const mealTarget = sanitizeMacros(body.meal_target);
        const mealType = ALLOWED_MEAL_TYPES.includes(body.meal_type as string) ? (body.meal_type as string) : null;
        if (!mealType || !mealTarget) {
          return new Response(JSON.stringify({ error: "invalid meal_type or meal_target" }), { status: 400, headers: CORS_HEADERS });
        }
        prompt = buildRegenerateMealPrompt(goal, lang, mealType, mealTarget);
      }

      return streamedJsonResponse(async () => {
        const { data: llmData, error: llmError } = await callLLM({
          messages:  [{ role: "user", content: prompt }],
          maxTokens: 2048,
        }, "ai-meal-plan");

        if (llmError || !llmData) {
          await releaseUsageSlot(supabaseAdmin, reservation.usageId);
          return { error: llmError ?? "AI service error" };
        }

        const text: string = llmData.text ?? "";
        const match = text.match(/\{[\s\S]*\}/);
        if (!match) {
          await releaseUsageSlot(supabaseAdmin, reservation.usageId);
          return { error: "Model did not return JSON" };
        }
        let result: unknown;
        try {
          result = JSON.parse(match[0]);
        } catch {
          await releaseUsageSlot(supabaseAdmin, reservation.usageId);
          return { error: "Model did not return valid JSON" };
        }

        return result;
      }, CORS_HEADERS);
    }

    // ─── Генерация полного плана — кэшируемо по (calories, goal, lang) ────────
    const cacheKey = mealPlanCacheKey(calories, goal, lang);
    const cached = await getCached(supabaseAdmin, cacheKey);
    if (cached) {
      bumpCacheHit(supabaseAdmin, cached.id, cached.hits);
      return new Response(JSON.stringify({ ...(cached.response as object), cached: true }), { headers: CORS_HEADERS });
    }

    const genReservation = await reserveUsageSlot(supabaseAdmin, user.id, "ai-meal-plan", DAILY_LIMIT);
    if (!genReservation.allowed) {
      return new Response(
        JSON.stringify({ error: "Daily limit reached", limit: DAILY_LIMIT }),
        { status: 429, headers: CORS_HEADERS },
      );
    }

    const prompt = buildPrompt(calories, goal, lang);
    return streamedJsonResponse(async () => {
      const { data: llmData, error: llmError } = await callLLM({
        messages:  [{ role: "user", content: prompt }],
        maxTokens: MAX_TOKENS,
      }, "ai-meal-plan");

      if (llmError || !llmData) {
        await releaseUsageSlot(supabaseAdmin, genReservation.usageId);
        return { error: llmError ?? "AI service error" };
      }

      const text: string = llmData.text ?? "";
      const match = text.match(/\{[\s\S]*\}/);
      if (!match) {
        await releaseUsageSlot(supabaseAdmin, genReservation.usageId);
        return { error: "Model did not return JSON" };
      }
      let result: unknown;
      try {
        result = JSON.parse(match[0]);
      } catch {
        await releaseUsageSlot(supabaseAdmin, genReservation.usageId);
        return { error: "Model did not return valid JSON" };
      }

      await saveToCache(supabaseAdmin, cacheKey, "ai-meal-plan", result, CACHE_TTL_DAYS * 24);

      return result;
    }, CORS_HEADERS);

  } catch (err: any) {
    console.error("[ai-meal-plan] error:", err);
    return new Response(JSON.stringify({ error: "Internal server error" }), { status: 500, headers: CORS_HEADERS });
  }
});
