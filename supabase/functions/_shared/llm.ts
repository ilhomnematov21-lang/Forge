import { createClient } from "jsr:@supabase/supabase-js@2";

const OPENROUTER_API_KEY  = Deno.env.get("OPENROUTER_API_KEY")!;
const OPENROUTER_BASE_URL = Deno.env.get("OPENROUTER_BASE_URL") ?? "https://openrouter.ai/api/v1";
// Необязательные заголовки атрибуции — влияют только на отображение приложения
// в рейтингах openrouter.ai, на работу API не влияют.
const SITE_URL             = Deno.env.get("OPENROUTER_SITE_URL")  ?? "https://forge.app";
const SITE_NAME            = Deno.env.get("OPENROUTER_SITE_NAME") ?? "Forge";
const SUPABASE_URL         = Deno.env.get("SUPABASE_URL")!;
const SUPABASE_ANON_KEY    = Deno.env.get("SUPABASE_ANON_KEY")!;
const SUPABASE_SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

// qwen/qwen3.7-plus поддерживает и function calling, и image input одновременно,
// поэтому по умолчанию используется для обеих констант — но они разделены на
// случай, если для фото-режима понадобится другая модель.
export const MODEL        = Deno.env.get("OPENROUTER_MODEL")        ?? "qwen/qwen3.7-plus";
export const VISION_MODEL = Deno.env.get("OPENROUTER_VISION_MODEL") ?? "qwen/qwen3.7-plus";

// Раньше температура вообще не передавалась (использовался дефолт провайдера,
// обычно ≤1.0). 1.15 — осознанное повышение разнообразия ответов, не
// выходящее за пределы связности (безопасный диапазон <1.5).
const DEFAULT_TEMPERATURE = Number(Deno.env.get("OPENROUTER_TEMPERATURE") ?? "1.15");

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

export const CORS_HEADERS_STREAM = {
  "Access-Control-Allow-Origin":  "*",
  "Access-Control-Allow-Headers": "Authorization, Content-Type",
  "Content-Type": "text/event-stream",
  "Cache-Control": "no-cache",
  "Connection": "keep-alive",
};

// Пока эта функция ждёт медленный upstream-вызов (LLM), клиенту не уходит ни
// одного байта — платформенный гейтвей перед edge-функцией (или сама мобильная
// сеть) видит "тихое" соединение и рвёт его по time-to-first-byte таймауту
// ДО того, как callLLM/streamLLM вообще успевает ответить. Раньше "чистая"
// ошибка/таймаут внутри callLLM/streamLLM не помогала именно поэтому — сама
// пауза ожидания ответа от OpenRouter ничем не была прикрыта на HTTP-уровне.
// Раз в HEARTBEAT_MS шлём один байт, чтобы соединение оставалось "живым".
const HEARTBEAT_MS = 15_000;

// Оборачивает медленный (не-стриминговый) вызов в HTTP-ответ с телом-стримом:
// заголовки клиенту уходят сразу, а пока `run()` не резолвится — раз в
// HEARTBEAT_MS шлём пробельный байт (валиден как незначащий whitespace в
// начале JSON, `res.json()`/`JSON.parse` у клиента его прозрачно пропускают).
// Как только `run()` готов — дописываем реальное JSON-тело и закрываем стрим.
// HTTP-статус всегда 200 (сменить его после начала стрима уже нельзя) —
// ошибки кодируются в теле как { error: "..." }, вызывающий код (клиент) уже
// умеет их читать через `data.error`.
export function streamedJsonResponse(
  run: () => Promise<unknown>,
  headers: Record<string, string>,
): Response {
  const encoder = new TextEncoder();
  const body = new ReadableStream<Uint8Array>({
    async start(controller) {
      let settled = false;
      const heartbeat = setInterval(() => {
        if (!settled) {
          try { controller.enqueue(encoder.encode(" ")); } catch { /* уже закрыт */ }
        }
      }, HEARTBEAT_MS);

      let result: unknown;
      try {
        result = await run();
      } catch (e) {
        console.error("[streamedJsonResponse] handler threw:", e);
        result = { error: "Internal server error" };
      } finally {
        settled = true;
        clearInterval(heartbeat);
      }

      controller.enqueue(encoder.encode(JSON.stringify(result)));
      controller.close();
    },
  });
  return new Response(body, { headers: { ...headers, "Content-Type": "application/json" } });
}

// ─── Auth ─────────────────────────────────────────────────────────────────────
// Явно фиксируем Database-generic как `any` в обоих createClient(...): без
// этого supabase-js подставляет свои дефолты по месту вызова, и они не
// совпадают между собой (TS2322), а .from()/.rpc() без известной схемы
// типизируются как `never` (TS2339/TS2345/TS2353).
type DbClient = ReturnType<typeof createClient<any>>;

export async function getAuthenticatedClients(
  req: Request,
): Promise<{ user: { id: string; [k: string]: unknown }; supabaseAdmin: DbClient } | null> {
  const authHeader = req.headers.get("Authorization");
  if (!authHeader) return null;

  const supabaseAdmin = createClient<any>(SUPABASE_URL, SUPABASE_SERVICE_KEY);
  const supabaseUser  = createClient<any>(SUPABASE_URL, SUPABASE_ANON_KEY, {
    global: { headers: { Authorization: authHeader } },
  });

  const { data: { user }, error } = await supabaseUser.auth.getUser();
  if (error || !user) return null;

  return { user: user as unknown as { id: string; [k: string]: unknown }, supabaseAdmin };
}

// ─── Rate limit ───────────────────────────────────────────────────────────────
// Остаток считается как limit минус число строк ai_usage с начала текущих
// суток — это скользящее окно, а не убывающий баланс, поэтому неиспользованные
// запросы не переносятся на следующий день и не накапливаются: в 00:00 счётчик
// естественным образом обнуляется (начало окна сдвигается), а remaining
// возвращается к limit.
//
// Раньше это был отдельный check (здесь), а фактическая запись использования
// (logUsage) происходила асинхронно ПОСЛЕ медленного вызова LLM — окно между
// ними позволяло двум параллельным запросам от одного юзера оба пройти check
// до того, как любой из них успевал что-то записать (TOCTOU race). Теперь
// check и insert — один атомарный RPC (check_and_increment_ai_usage,
// сериализован advisory-локом на стороне БД, см. миграцию 20260722000000).
// Слот резервируется ДО вызова LLM; если сам вызов LLM потом падает,
// вызывающий код обязан откатить его через releaseUsageSlot, иначе неудачные
// попытки будут напрасно жечь дневной лимit пользователя.
export interface UsageReservation {
  allowed:   boolean;
  used:      number;
  remaining: number;
  usageId:   string | null;
}

export async function reserveUsageSlot(
  supabaseAdmin: DbClient,
  userId: string,
  feature: string,
  limit: number,
): Promise<UsageReservation> {
  const { data, error } = await supabaseAdmin.rpc("check_and_increment_ai_usage", {
    p_user_id:     userId,
    p_feature:     feature,
    p_daily_limit: limit,
  });
  if (error) {
    console.error(`[reserveUsageSlot] rpc failed for ${feature}:`, error.message);
    // Fail closed — если проверить лимит нельзя, не пускаем запрос к платному LLM.
    return { allowed: false, used: limit, remaining: 0, usageId: null };
  }
  const row = Array.isArray(data) ? data[0] : data;
  return {
    allowed:   !!row?.allowed,
    used:      row?.used ?? limit,
    remaining: row?.remaining ?? 0,
    usageId:   row?.usage_id ?? null,
  };
}

// Откатывает резерв, если сам вызов LLM не удался — неудачная попытка не
// должна списываться с дневного лимита пользователя. Await'ится и логирует
// ошибку: раньше это был fire-and-forget вызов (`.then(() => {})`), из-за
// чего сбой самого отката (например, RLS/сетевая ошибка) проходил незамеченным
// — пользователь молча терял слот дневного лимита за неудачную попытку.
export async function releaseUsageSlot(supabaseAdmin: DbClient, usageId: string | null): Promise<void> {
  if (!usageId) return;
  const { error } = await supabaseAdmin.from("ai_usage").delete().eq("id", usageId);
  if (error) {
    console.error("[releaseUsageSlot] failed to release usage slot:", usageId, error.message);
  }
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
// Единственное место, где известны провайдер и форма его API (сейчас —
// OpenRouter, единая точка входа к моделям разных вендоров через OpenAI-
// совместимый формат). Вызывающий код работает с провайдер-независимыми
// messages/tools и получает нормализованный { text, toolInput }. Смена
// провайдера ИЛИ модели в будущем = переписать/переконфигурировать только
// этот файл, не трогая ai-coach/ai-chef/ai-meal-plan.
//
// Кэширование зависит от того, какая модель стоит за MODEL/VISION_MODEL:
// OpenRouter прозрачно проксирует prompt caching конкретного провайдера.
// Anthropic/Vertex/Azure/AWS кэшируют автоматически по любому запросу;
// OpenAI/DeepSeek/Gemini 2.5 — тоже автоматически (implicit); Alibaba (Qwen)
// требует явной пометки через cache_control на конкретном сообщении — это
// и делает cacheSystem ниже. Порог для Qwen — от ~1024 токенов на блок,
// ниже порога маркер просто не даёт эффекта, без ошибки.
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
  // Помечает system-промпт cache_control: ephemeral для провайдеров с явным
  // кэшированием (сейчас — Qwen через OpenRouter). Игнорируется остальными.
  cacheSystem?: boolean;
  temperature?: number;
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

// Supabase Edge Functions обрывают воркер по жёсткому wall-clock лимиту
// платформы — если OpenRouter завис/тормозит дольше этого лимита, вся
// функция убивается ДО отправки ответа, и клиент получает не JSON-ошибку,
// а голый разрыв соединения ("Failed to send a request to the Edge
// Function" / "stream was reset"). Обрываем сами запрос к OpenRouter с
// запасом раньше платформенного лимита, чтобы всегда успеть вернуть чистый
// { error } клиенту.
const UPSTREAM_TIMEOUT_MS = 90_000;

export async function callLLM(
  opts: LLMCallOptions,
  logTag = "callLLM",
): Promise<{ data: LLMResult; error: null } | { data: null; error: string }> {
  const model = hasImage(opts.messages) ? VISION_MODEL : MODEL;

  const payload: Record<string, unknown> = {
    model,
    max_tokens:  opts.maxTokens,
    temperature: opts.temperature ?? DEFAULT_TEMPERATURE,
    messages:    toProviderMessages(opts.system, opts.messages, opts.cacheSystem),
  };
  if (opts.tools?.length) {
    payload.tools       = toProviderTools(opts.tools);
    payload.tool_choice = "auto";
  }

  const timeoutController = new AbortController();
  const timeoutId = setTimeout(() => timeoutController.abort(), UPSTREAM_TIMEOUT_MS);

  let res: Response;
  try {
    res = await fetch(`${OPENROUTER_BASE_URL}/chat/completions`, {
      method: "POST",
      headers: {
        "Authorization":  `Bearer ${OPENROUTER_API_KEY}`,
        "Content-Type":   "application/json",
        "HTTP-Referer":   SITE_URL,
        "X-OpenRouter-Title": SITE_NAME,
      },
      body: JSON.stringify(payload),
      signal: timeoutController.signal,
    });
  } catch (e: any) {
    console.error(`[${logTag}] OpenRouter fetch failed:`, e?.name === "AbortError" ? "timeout" : e);
    return { data: null, error: "AI service error" };
  } finally {
    clearTimeout(timeoutId);
  }

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    console.error(`[${logTag}] OpenRouter API error ${res.status}:`, (err as any)?.error?.message ?? (err as any)?.message);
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

// ─── LLM stream ───────────────────────────────────────────────────────────────
// Только для текстовых (без tools/image) запросов с прогрессивным выводом —
// сейчас это только ai-coach. Нормализует OpenRouter'овский OpenAI-формат SSE
// (`data: {"choices":[{"delta":{"content":"..."}}]}`, терминатор
// `data: [DONE]`) в минимальный провайдер-независимый формат:
// `data: {"delta":"..."}\n\n` ... `data: {"done":true}\n\n` /
// `data: {"error":"..."}\n\n`. Это сохраняет то же свойство архитектуры, что
// и callLLM — смена провайдера = правки только в этом файле.
//
// ВАЖНО: сам запрос к OpenRouter выполняется ВНУТРИ ReadableStream.start(), а
// не до его создания. Раньше fetch к OpenRouter ждали снаружи стрима — пока
// модель не пришлёт хотя бы заголовки ответа, клиент не получал от нашей
// функции вообще ни одного байта, и это самое "тихое" окно (иногда десятки
// секунд — время до первого токена у модели) рвалось платформенным гейтвеем
// ("stream was reset: CANCEL") ещё до того, как heartbeat внутри стрима
// успевал хоть раз сработать. Теперь heartbeat стартует с t=0.
export async function streamLLM(
  opts: LLMCallOptions,
  // ok=false — стрим оборвался (сетевая ошибка/таймаут ИЛИ клиент
  // отключился/отменил запрос до завершения) — вызывающий код не должен
  // списывать дневной лимит и сохранять пустой/обрезанный ответ за такой вызов.
  // Может быть async (например, чтобы await'ить releaseUsageSlot) — стрим
  // ждёт её завершения перед тем, как отпустить контроллер.
  onDone: (fullText: string, ok: boolean) => void | Promise<void>,
  logTag = "streamLLM",
): Promise<{ stream: ReadableStream<Uint8Array> }> {
  const model = hasImage(opts.messages) ? VISION_MODEL : MODEL;

  const payload: Record<string, unknown> = {
    model,
    max_tokens:  opts.maxTokens,
    temperature: opts.temperature ?? DEFAULT_TEMPERATURE,
    messages:    toProviderMessages(opts.system, opts.messages, opts.cacheSystem),
    stream:      true,
  };

  const encoder = new TextEncoder();
  const decoder = new TextDecoder();
  let fullText  = "";
  let ok        = true;
  let reader: ReadableStreamDefaultReader<Uint8Array> | null = null;

  const readable = new ReadableStream<Uint8Array>({
    async start(controller) {
      let lastChunkAt = Date.now();
      const heartbeat = setInterval(() => {
        if (Date.now() - lastChunkAt >= HEARTBEAT_MS) {
          try { controller.enqueue(encoder.encode(": ping\n\n")); } catch { /* уже закрыт */ }
        }
      }, HEARTBEAT_MS);

      const timeoutController = new AbortController();
      const timeoutId = setTimeout(() => timeoutController.abort(), UPSTREAM_TIMEOUT_MS);

      try {
        let res: Response;
        try {
          res = await fetch(`${OPENROUTER_BASE_URL}/chat/completions`, {
            method: "POST",
            headers: {
              "Authorization":  `Bearer ${OPENROUTER_API_KEY}`,
              "Content-Type":   "application/json",
              "HTTP-Referer":   SITE_URL,
              "X-OpenRouter-Title": SITE_NAME,
            },
            body: JSON.stringify(payload),
            signal: timeoutController.signal,
          });
        } catch (e: any) {
          ok = false;
          console.error(`[${logTag}] OpenRouter fetch failed:`, e?.name === "AbortError" ? "timeout" : e);
          controller.enqueue(encoder.encode(`data: ${JSON.stringify({ error: "AI service error" })}\n\n`));
          return;
        }

        if (!res.ok || !res.body) {
          ok = false;
          const err = await res.json().catch(() => ({}));
          console.error(`[${logTag}] OpenRouter API error ${res.status}:`, (err as any)?.error?.message ?? (err as any)?.message);
          controller.enqueue(encoder.encode(`data: ${JSON.stringify({ error: "AI service error" })}\n\n`));
          return;
        }

        reader = res.body.getReader();
        let buffer = "";

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          lastChunkAt = Date.now();

          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split("\n");
          buffer = lines.pop() ?? "";

          for (const line of lines) {
            const trimmed = line.trim();
            if (!trimmed.startsWith("data:")) continue;
            const data = trimmed.slice(5).trim();
            if (data === "[DONE]") continue;

            try {
              const parsed = JSON.parse(data);
              const delta: string | undefined = parsed?.choices?.[0]?.delta?.content;
              if (delta) {
                fullText += delta;
                controller.enqueue(encoder.encode(`data: ${JSON.stringify({ delta })}\n\n`));
              }
            } catch {
              // неполный/не-JSON фрагмент — игнорируем
            }
          }
        }
        controller.enqueue(encoder.encode(`data: ${JSON.stringify({ done: true })}\n\n`));
      } catch (e) {
        ok = false;
        console.error(`[${logTag}] stream read error:`, e);
      } finally {
        clearTimeout(timeoutId);
        clearInterval(heartbeat);
        controller.close();
        await onDone(fullText, ok);
      }
    },
    cancel() {
      // Клиент отключился/отменил запрос до завершения стрима — не списываем лимит.
      ok = false;
      reader?.cancel().catch(() => {});
    },
  });

  return { stream: readable };
}
