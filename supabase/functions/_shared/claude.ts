import { createClient } from "jsr:@supabase/supabase-js@2";

const ANTHROPIC_API_KEY   = Deno.env.get("ANTHROPIC_API_KEY")!;
const SUPABASE_URL         = Deno.env.get("SUPABASE_URL")!;
const SUPABASE_ANON_KEY    = Deno.env.get("SUPABASE_ANON_KEY")!;
const SUPABASE_SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

export const MODEL = "claude-haiku-4-5-20251001";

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

// ─── Claude call ──────────────────────────────────────────────────────────────
export interface ClaudeCallOptions {
  messages:       unknown[];
  maxTokens:      number;
  system?:        unknown[];
  tools?:         unknown[];
  toolChoice?:    unknown;
  promptCaching?: boolean;
}

export async function callClaude(
  opts: ClaudeCallOptions,
  logTag = "callClaude",
): Promise<{ data: unknown; error: null } | { data: null; error: string }> {
  const headers: Record<string, string> = {
    "x-api-key":         ANTHROPIC_API_KEY,
    "anthropic-version": "2023-06-01",
    "content-type":      "application/json",
  };
  if (opts.promptCaching) headers["anthropic-beta"] = "prompt-caching-2024-07-31";

  const payload: Record<string, unknown> = {
    model:      MODEL,
    max_tokens: opts.maxTokens,
    messages:   opts.messages,
  };
  if (opts.system)     payload.system      = opts.system;
  if (opts.tools)      payload.tools       = opts.tools;
  if (opts.toolChoice) payload.tool_choice = opts.toolChoice;

  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers,
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    console.error(`[${logTag}] Claude API error ${res.status}:`, (err as any)?.error?.message);
    return { data: null, error: "AI service error" };
  }

  return { data: await res.json(), error: null };
}

// ─── Usage logging ────────────────────────────────────────────────────────────
export async function logUsage(
  supabaseAdmin: DbClient,
  userId: string,
  feature: string,
): Promise<void> {
  await supabaseAdmin.from("ai_usage").insert({ user_id: userId, feature });
}
