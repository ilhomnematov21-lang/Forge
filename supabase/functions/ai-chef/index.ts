import { createClient } from "jsr:@supabase/supabase-js@2";

// ─── Конфиг ───────────────────────────────────────────────────────────────────
const ANTHROPIC_API_KEY  = Deno.env.get("ANTHROPIC_API_KEY")!;
const SUPABASE_URL        = Deno.env.get("SUPABASE_URL")!;
const SUPABASE_SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

const MODEL        = "claude-haiku-4-5-20251001";
const MAX_TOKENS   = 2048;
const DAILY_LIMIT  = 10; // запросов в день на пользователя

// ─── Prompts ──────────────────────────────────────────────────────────────────
const PHOTO_PROMPT = `You are an AI chef. Look at the photo and identify all visible food items/ingredients.
Then create 2–3 real recipes from these ingredients with detailed step-by-step instructions.
For each recipe calculate exact macros per serving.
Reply ONLY in JSON, no markdown, no explanations:
{
  "detected_ingredients": ["..."],
  "recipes": [
    {
      "name": "Recipe name",
      "time_minutes": 30,
      "servings": 2,
      "ingredients": ["200g chicken breast", "..."],
      "steps": ["Cut chicken into cubes...", "..."],
      "nutrition_per_serving": {"calories": 350, "protein": 30, "fat": 8, "carbs": 25}
    }
  ]
}`;

const textPrompt = (items: string) =>
  `You are an AI chef. Create 2–3 delicious recipes from the following ingredients: ${items}.
Use only the listed ingredients (plus basic spices/oil/salt).
Provide detailed step-by-step instructions and calculate exact macros per serving.
Reply ONLY in JSON, no markdown, no explanations:
{
  "recipes": [
    {
      "name": "Recipe name",
      "time_minutes": 30,
      "servings": 2,
      "ingredients": ["200g chicken breast", "..."],
      "steps": ["Cut...", "..."],
      "nutrition_per_serving": {"calories": 350, "protein": 30, "fat": 8, "carbs": 25}
    }
  ]
}`;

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

    // 2. Rate limit: считаем запросы за сегодня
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

    // 3. Парсим запрос
    const body = await req.json() as {
      mode:          "photo" | "text";
      imageBase64?:  string;
      ingredients?:  string;
    };

    // 4. Формируем сообщение для Claude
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

    // 5. Вызываем Claude
    const claudeRes = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "x-api-key":         ANTHROPIC_API_KEY,
        "anthropic-version": "2023-06-01",
        "content-type":      "application/json",
      },
      body: JSON.stringify({ model: MODEL, max_tokens: MAX_TOKENS, messages }),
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

    // Извлекаем JSON из ответа
    const match = text.match(/\{[\s\S]*\}/);
    if (!match) {
      return new Response(JSON.stringify({ error: "Model did not return JSON" }), { status: 502, headers: corsHeaders });
    }
    const result = JSON.parse(match[0]);

    // 6. Логируем использование
    await supabaseAdmin.from("ai_usage").insert({ user_id: user.id, feature: "ai-chef" });

    return new Response(JSON.stringify(result), { headers: corsHeaders });

  } catch (err: any) {
    console.error("[ai-chef] error:", err);
    return new Response(
      JSON.stringify({ error: "Internal server error" }),
      { status: 500, headers: corsHeaders },
    );
  }
});
