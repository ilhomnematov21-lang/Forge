import { createClient } from "jsr:@supabase/supabase-js@2";

const QWEN_API_KEY        = Deno.env.get("QWEN_API_KEY")!;
// DashScope has separate regions with separate keys/endpoints — international
// vs China. Override QWEN_BASE_URL via `supabase secrets set` if the key was
// issued for the China region (https://dashscope.aliyuncs.com/compatible-mode/v1).
const QWEN_BASE_URL       = Deno.env.get("QWEN_BASE_URL") ?? "https://dashscope-intl.aliyuncs.com/compatible-mode/v1";
const SUPABASE_URL         = Deno.env.get("SUPABASE_URL")!;
const SUPABASE_ANON_KEY    = Deno.env.get("SUPABASE_ANON_KEY")!;
const SUPABASE_SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

// Текстовая модель и vision-модель — отдельные константы, потому что не все
// модели Qwen одинаково хорошо поддерживают function calling + изображения
// одновременно. callLLM сам выбирает нужную по наличию image-блока в messages.
export const MODEL        = Deno.env.get("QWEN_MODEL")        ?? "qwen-plus";
export const VISION_MODEL = Deno.env.get("QWEN_VISION_MODEL") ?? "qwen-vl-plus";

// ─── CORS ─────────────────────────────────────────────────────────────────────
export const CORS_PREFLIGHT = new Response(null, {
  headers: {
    "Access-Control-Allow-Origin":  "*",
    "Access-Control-Allow-Headers": "Authorization, Content-Type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
  },
});

export const CORS_HEADERS = {
  "Access-Control-Allow-Origin":  "*",
  "Access-Control-Allow-Headers": "Authorization, Content-Type",
  "Content-Type": "application/json",
};

// ─── Auth ─────────────────────────────────────────────────────────────────────
type DbClient = ReturnType<typeof createClient>;

export async function getAuthenticatedClients(
  req: Request,
): Promise<{ user: { id: string; [k: string]: unknown }; supabaseAdmin: DbClient } | null> {
  const authHeader = req.headers.get("Authorization");
  if (!authHeader) return null;

  const supabaseAdmin = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY);
  const supabaseUser  = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    global: { headers: { Authorization: authHeader } },
  });

  const { data: { user }, error } = await supabaseUser.auth.getUser();
  if (error || !user) return null;

  return { user: user as { id: string; [k: string]: unknown }, supabaseAdmin };
}

// ─── Rate limit ───────────────────────────────────────────────────────────────
export async function isOverDailyLimit(
  supabaseAdmin: DbClient,
  userId: string,
  feature: string,
  limit: number,
): Promise<boolean> {
  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);
  const { count } = await supabaseAdmin
    .from("ai_usage")
    .select("id", { count: "exact", head: true })
    .eq("user_id", userId)
    .eq("feature", feature)
    .gte("created_at", todayStart.toISOString());
  return (count ?? 0) >= limit;
}

// ─── Cache ────────────────────────────────────────────────────────────────────
export async function getCached(
  supabaseAdmin: DbClient,
  cacheKey: string,
): Promise<{ id: string; response: unknown; hits: number } | null> {
  const { data } = await supabaseAdmin
    .from("ai_cache")
    .select("id, response, hits")
    .eq("cache_key", cacheKey)
    .gt("expires_at", new Date().toISOString())
    .maybeSingle();
  return (data as { id: string; response: unknown; hits: number } | null) ?? null;
}

export function bumpCacheHit(supabaseAdmin: DbClient, id: string, currentHits: number): void {
  supabaseAdmin.from("ai_cache").update({ hits: currentHits + 1 }).eq("id", id).then(() => {});
}

export async function saveToCache(
  supabaseAdmin: DbClient,
  cacheKey: string,
  feature: string,
  response: unknown,
  ttlHours: number,
): Promise<void> {
  const expiresAt = new Date();
  expiresAt.setHours(expiresAt.getHours() + ttlHours);
  await supabaseAdmin.from("ai_cache").upsert(
    { cache_key: cacheKey, feature, response, hits: 0, expires_at: expiresAt.toISOString() },
    { onConflict: "cache_key" },
  );
}

// ─── LLM call ─────────────────────────────────────────────────────────────────
// Единственное место, где известны провайдер и форма его API (сейчас — Qwen /
// DashScope, OpenAI-совместимый режим). Вызывающий код работает с провайдер-
// независимыми messages/tools и получает нормализованный { text, toolInput }.
// Смена провайдера в будущем = переписать тело этого файла, не трогая вызовы.
//
// Кэширование у DashScope двухуровневое:
//  - Implicit cache — автоматическая, без единой строчки кода: повторяющийся
//    префикс запроса (system + история диалога) кэшируется сам, если он не
//    короче ~256 токенов. Это и есть основной выигрыш для ai-coach — каждое
//    следующее сообщение в диалоге переотправляет всю историю целиком.
//  - Explicit cache — опциональная, через cache_control (см. cacheSystem ниже),
//    но требует ≥1024 токенов на промпт и поддерживается не всеми моделями.
export type LLMContentBlock =
  | { type: "text"; text: string }
  | { type: "image"; mediaType: string; data: string }; // data: base64 без префикса

export interface LLMMessage {
  role:    "user" | "assistant";
  content: string | LLMContentBlock[];
}

export interface LLMTool {
  name:        string;
  description: string;
  inputSchema: Record<string, unknown>;
}

export interface LLMCallOptions {
  messages:     LLMMessage[];
  maxTokens:    number;
  system?:      string;
  tools?:       LLMTool[];
  // Explicit Context Cache DashScope: помечает system-промпт для кэширования
  // (cache_control: ephemeral). Работает только если промпт ≥1024 токенов —
  // ниже порога API молча игнорирует маркер, ошибки не будет.
  cacheSystem?: boolean;
}

export interface LLMResult {
  text:      string | null;
  toolInput: Record<string, unknown> | null;
}

function hasImage(messages: LLMMessage[]): boolean {
  return messages.some(
    (m) => Array.isArray(m.content) && m.content.some((b) => b.type === "image"),
  );
}

function toProviderMessages(
  system: string | undefined,
  messages: LLMMessage[],
  cacheSystem: boolean | undefined,
): unknown[] {
  const out: unknown[] = [];
  if (system) {
    out.push(
      cacheSystem
        ? { role: "system", content: [{ type: "text", text: system, cache_control: { type: "ephemeral" } }] }
        : { role: "system", content: system },
    );
  }

  for (const m of messages) {
    if (typeof m.content === "string") {
      out.push({ role: m.role, content: m.content });
      continue;
    }
    out.push({
      role: m.role,
      content: m.content.map((b) =>
        b.type === "text"
          ? { type: "text", text: b.text }
          : { type: "image_url", image_url: { url: `data:${b.mediaType};base64,${b.data}` } },
      ),
    });
  }
  return out;
}

function toProviderTools(tools: LLMTool[]): unknown[] {
  return tools.map((t) => ({
    type: "function",
    function: { name: t.name, description: t.description, parameters: t.inputSchema },
  }));
}

export async function callLLM(
  opts: LLMCallOptions,
  logTag = "callLLM",
): Promise<{ data: LLMResult; error: null } | { data: null; error: string }> {
  const model = hasImage(opts.messages) ? VISION_MODEL : MODEL;

  const payload: Record<string, unknown> = {
    model,
    max_tokens: opts.maxTokens,
    messages:   toProviderMessages(opts.system, opts.messages, opts.cacheSystem),
  };
  if (opts.tools?.length) {
    payload.tools       = toProviderTools(opts.tools);
    payload.tool_choice = "auto";
  }

  const res = await fetch(`${QWEN_BASE_URL}/chat/completions`, {
    method: "POST",
    headers: {
      "Authorization": `Bearer ${QWEN_API_KEY}`,
      "Content-Type":  "application/json",
    },
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    console.error(`[${logTag}] Qwen API error ${res.status}:`, (err as any)?.error?.message ?? (err as any)?.message);
    return { data: null, error: "AI service error" };
  }

  const raw    = await res.json();
  const choice = (raw as any)?.choices?.[0]?.message;
  const call   = choice?.tool_calls?.[0];

  let toolInput: Record<string, unknown> | null = null;
  if (call?.function?.arguments) {
    try { toolInput = JSON.parse(call.function.arguments); } catch { toolInput = null; }
  }

  return {
    data: {
      text:      choice?.content ?? null,
      toolInput,
    },
    error: null,
  };
}

// ─── Usage logging ────────────────────────────────────────────────────────────
export async function logUsage(
  supabaseAdmin: DbClient,
  userId: string,
  feature: string,
): Promise<void> {
  await supabaseAdmin.from("ai_usage").insert({ user_id: userId, feature });
}
