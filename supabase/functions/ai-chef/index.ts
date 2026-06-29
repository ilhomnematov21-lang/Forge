import { createClient } from "jsr:@supabase/supabase-js@2";

// ─── Конфиг ───────────────────────────────────────────────────────────────────
const ANTHROPIC_API_KEY  = Deno.env.get("ANTHROPIC_API_KEY")!;
const SUPABASE_URL        = Deno.env.get("SUPABASE_URL")!;
const SUPABASE_SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

const MODEL            = "claude-haiku-4-5-20251001";
const MAX_TOKENS       = 2048;
const DAILY_LIMIT      = 10; // запросов в день на пользователя
const CACHE_TTL_HOURS  = 24;  // рецепты из одних и тех же ингредиентов не меняются

// Нормализация для cache key: lowercase, разбиваем по знакам препинания/пробелам, сортируем
function chefTextCacheKey(ingredients: string): string {
  const normalized = ingredients
    .toLowerCase()
    .split(/[,;\s]+/)
    .map(t => t.trim())
    .filter(Boolean)
    .sort()
    .join(",");
  return `chef-text:${normalized}`;
}

// ─── Tool schema (forced structured output) ───────────────────────────────────
const RECIPE_TOOL = {
  name: "return_recipes",
  description: "Return recipes with macros. Always call this tool with your answer.",
  input_schema: {
    type: "object",
    properties: {
      detected_ingredients: {
        type: "array", items: { type: "string" },
        description: "Ingredients detected from photo (omit for text mode)",
      },
      recipes: {
        type: "array",
        items: {
          type: "object",
          properties: {
            name:         { type: "string" },
            time_minutes: { type: "integer" },
            servings:     { type: "integer" },
            ingredients:  { type: "array", items: { type: "string" } },
            steps:        { type: "array", items: { type: "string" } },
            nutrition_per_serving: {
              type: "object",
              properties: {
                calories: { type: "integer" },
                protein:  { type: "number"  },
                fat:      { type: "number"  },
                carbs:    { type: "number"  },
              },
              required: ["calories", "protein", "fat", "carbs"],
            },
          },
          required: ["name", "time_minutes", "servings", "ingredients", "steps", "nutrition_per_serving"],
        },
      },
    },
    required: ["recipes"],
  },
};

// ─── Prompts ──────────────────────────────────────────────────────────────────
const PHOTO_PROMPT =
  "You are an AI chef. Look at the photo and identify all visible food items/ingredients. " +
  "Then create 2–3 real recipes from these ingredients with detailed step-by-step instructions. " +
  "Calculate exact macros per serving. Call the return_recipes tool with your answer.";

const textPrompt = (items: string) =>
  `You are an AI chef. Create 2–3 delicious recipes from these ingredients: ${items}. ` +
  "Use only the listed ingredients (plus basic spices/oil/salt). " +
  "Provide detailed step-by-step instructions and calculate exact macros per serving. " +
  "Call the return_recipes tool with your answer.";

// ─── Handler ──────────────────────────────────────────────────────────────────
Deno.serve(async (req: Request) => {
  // CORS preflight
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
    // 1. Проверяем авторизацию
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401, headers: corsHeaders });
    }

    // Используем service role для работы с БД, но user JWT для идентификации
    const supabaseAdmin = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY);
    const supabaseUser  = createClient(SUPABASE_URL, Deno.env.get("SUPABASE_ANON_KEY")!, {
      global: { headers: { Authorization: authHeader } },
    });

    const { data: { user }, error: authError } = await supabaseUser.auth.getUser();
    if (authError || !user) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401, headers: corsHeaders });
    }

    // 2. Парсим запрос (до rate limit — нужно знать mode для кэша)
    const body = await req.json() as {
      mode:          "photo" | "text";
      imageBase64?:  string;
      ingredients?:  string;
    };

    // 3. Кэш (только для text-режима — фото всегда уникальны)
    let cacheKey: string | null = null;
    if (body.mode === "text" && body.ingredients?.trim()) {
      const safeIngr = body.ingredients.replace(/[<>{}\\]/g, "").slice(0, 500);
      cacheKey = chefTextCacheKey(safeIngr);

      const { data: cached } = await supabaseAdmin
        .from("ai_cache")
        .select("id, response")
        .eq("cache_key", cacheKey)
        .gt("expires_at", new Date().toISOString())
        .maybeSingle();

      if (cached) {
        supabaseAdmin
          .from("ai_cache")
          .update({ hits: (cached as any).hits + 1 })
          .eq("id", (cached as any).id)
          .then(() => {});
        return new Response(JSON.stringify({ ...(cached as any).response, cached: true }), { headers: corsHeaders });
      }
    }

    // 4. Rate limit (только для реальных вызовов Claude)
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);

    const { count } = await supabaseAdmin
      .from("ai_usage")
      .select("id", { count: "exact", head: true })
      .eq("user_id", user.id)
      .eq("feature", "ai-chef")
      .gte("created_at", todayStart.toISOString());

    if ((count ?? 0) >= DAILY_LIMIT) {
      return new Response(
        JSON.stringify({ error: "Daily limit reached", limit: DAILY_LIMIT }),
        { status: 429, headers: corsHeaders },
      );
    }

    // 5. Формируем сообщение для Claude
    let messages: object[];
    if (body.mode === "photo") {
      if (!body.imageBase64) {
        return new Response(JSON.stringify({ error: "imageBase64 required" }), { status: 400, headers: corsHeaders });
      }
      if (body.imageBase64.length > 5_000_000) {
        return new Response(JSON.stringify({ error: "Image too large (max ~3.5MB)" }), { status: 413, headers: corsHeaders });
      }
      messages = [{
        role: "user",
        content: [
          { type: "image", source: { type: "base64", media_type: "image/jpeg", data: body.imageBase64 } },
          { type: "text",  text: PHOTO_PROMPT },
        ],
      }];
    } else {
      if (!body.ingredients?.trim()) {
        return new Response(JSON.stringify({ error: "ingredients required" }), { status: 400, headers: corsHeaders });
      }
      if (body.ingredients.length > 500) {
        return new Response(JSON.stringify({ error: "ingredients too long (max 500 chars)" }), { status: 400, headers: corsHeaders });
      }
      const safeIngredients = body.ingredients.replace(/[<>{}\\]/g, "").slice(0, 500);
      messages = [{ role: "user", content: textPrompt(safeIngredients) }];
    }

    // 6. Вызываем Claude
    const claudeRes = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "x-api-key":         ANTHROPIC_API_KEY,
        "anthropic-version": "2023-06-01",
        "content-type":      "application/json",
      },
      body: JSON.stringify({ model: MODEL, max_tokens: MAX_TOKENS, messages, tools: [RECIPE_TOOL], tool_choice: { type: "auto" } }),
    });

    if (!claudeRes.ok) {
      const err = await claudeRes.json().catch(() => ({}));
      return new Response(
        JSON.stringify({ error: (err as any)?.error?.message ?? `Claude HTTP ${claudeRes.status}` }),
        { status: 502, headers: corsHeaders },
      );
    }

    const claudeData = await claudeRes.json();

    // Извлекаем tool_use блок (гарантированно структурированный JSON)
    const toolUse = (claudeData.content ?? []).find(
      (b: any) => b.type === "tool_use" && b.name === "return_recipes",
    );
    if (!toolUse) {
      // Модель не вызвала инструмент — не списываем лимит
      return new Response(JSON.stringify({ error: "Model did not return structured output" }), { status: 502, headers: corsHeaders });
    }
    const result = toolUse.input;

    // 7. Логируем использование + сохраняем в кэш (text mode)
    const saves: Promise<any>[] = [
      supabaseAdmin.from("ai_usage").insert({ user_id: user.id, feature: "ai-chef" }),
    ];
    if (cacheKey) {
      const expiresAt = new Date();
      expiresAt.setHours(expiresAt.getHours() + CACHE_TTL_HOURS);
      saves.push(
        supabaseAdmin.from("ai_cache").upsert(
          { cache_key: cacheKey, feature: "ai-chef", response: result, hits: 0, expires_at: expiresAt.toISOString() },
          { onConflict: "cache_key" },
        ),
      );
    }
    await Promise.all(saves);

    return new Response(JSON.stringify(result), { headers: corsHeaders });

  } catch (err: any) {
    console.error("[ai-chef] error:", err);
    return new Response(
      JSON.stringify({ error: "Internal server error" }),
      { status: 500, headers: corsHeaders },
    );
  }
});
