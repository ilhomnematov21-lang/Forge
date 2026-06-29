import { createClient } from "jsr:@supabase/supabase-js@2";

const ANTHROPIC_API_KEY   = Deno.env.get("ANTHROPIC_API_KEY")!;
const SUPABASE_URL         = Deno.env.get("SUPABASE_URL")!;
const SUPABASE_SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

const MODEL       = "claude-haiku-4-5-20251001";
const MAX_TOKENS  = 1024;
const DAILY_LIMIT = 20;

// system передаём как массив блоков с cache_control — Anthropic кэширует промпт на стороне сервера,
// что экономит input tokens при многократных диалогах (эффективно когда >1024 токенов).
// Текущий промпт ~200 токенов, но cache_control корректно игнорируется если ниже порога.
const SYSTEM_BLOCKS = [
  {
    type: "text",
    text:
      "You are Forge Coach — a professional fitness and nutrition coach with 10+ years of experience.\n" +
      "You help users with:\n" +
      "- Exercise technique and proper form\n" +
      "- Workout planning and muscle group targeting\n" +
      "- Nutrition advice, meal planning, and calorie/macro calculations\n" +
      "- Injury prevention and safer exercise alternatives\n" +
      "- Progress tracking and goal setting\n" +
      "- Recovery, rest days, and sleep quality\n\n" +
      "Rules:\n" +
      "- Keep answers concise and practical (2–5 sentences unless a detailed plan is explicitly requested)\n" +
      "- Use bullet points when listing multiple items\n" +
      "- If the user mentions pain or injury, always recommend consulting a doctor first\n" +
      "- If you don't know something, say so honestly\n" +
      "- ALWAYS respond in the same language the user writes in (Russian or English)\n" +
      "- You are NOT a medical professional. Never diagnose conditions.",
    cache_control: { type: "ephemeral" },
  },
];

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

    // Rate limit: отдельный счётчик для ai-coach
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);

    const { count } = await supabaseAdmin
      .from("ai_usage")
      .select("id", { count: "exact", head: true })
      .eq("user_id", user.id)
      .eq("feature", "ai-coach")
      .gte("created_at", todayStart.toISOString());

    if ((count ?? 0) >= DAILY_LIMIT) {
      return new Response(
        JSON.stringify({ error: "Daily limit reached", limit: DAILY_LIMIT }),
        { status: 429, headers: corsHeaders },
      );
    }

    const body = await req.json() as {
      messages: { role: "user" | "assistant"; content: string }[];
    };

    if (!body.messages?.length) {
      return new Response(JSON.stringify({ error: "messages required" }), { status: 400, headers: corsHeaders });
    }
    if (body.messages.length > 40) {
      return new Response(JSON.stringify({ error: "Too many messages" }), { status: 400, headers: corsHeaders });
    }
    // Ограничиваем длину каждого сообщения
    body.messages = body.messages.map((m: any) => ({
      ...m,
      content: typeof m.content === "string" ? m.content.slice(0, 2000) : m.content,
    }));

    const claudeRes = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "x-api-key":           ANTHROPIC_API_KEY,
        "anthropic-version":   "2023-06-01",
        "anthropic-beta":      "prompt-caching-2024-07-31",
        "content-type":        "application/json",
      },
      body: JSON.stringify({
        model:      MODEL,
        max_tokens: MAX_TOKENS,
        system:     SYSTEM_BLOCKS,
        messages:   body.messages,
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
    const reply: string = claudeData.content?.[0]?.text ?? "";

    await supabaseAdmin.from("ai_usage").insert({ user_id: user.id, feature: "ai-coach" });

    return new Response(JSON.stringify({ reply }), { headers: corsHeaders });

  } catch (err: any) {
    console.error("[ai-coach] error:", err);
    return new Response(
      JSON.stringify({ error: "Internal server error" }),
      { status: 500, headers: corsHeaders },
    );
  }
});
