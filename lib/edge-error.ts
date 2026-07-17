// supabase-js кладёт тело non-2xx ответа edge-функции не в `data`, а в
// `error.context` (Response), а `error.message` — общая фраза "Edge Function
// returned a non-2xx status code". Без этого наши {error, limit} JSON-тела
// (daily limit, invalid input и т.д.) никогда не доходят до пользователя.
export async function edgeErrorBody(error: any): Promise<{ error?: string; limit?: number } | null> {
  try {
    const ctx = error?.context;
    if (ctx && typeof ctx.json === "function") {
      return await ctx.clone().json();
    }
  } catch {
    // тело не JSON или уже прочитано — просто нет данных
  }
  return null;
}

// Транзиентный обрыв соединения (HTTP/2 "stream was reset", таймаут на
// нестабильной мобильной сети) ДО получения ответа — supabase-js возвращает
// FunctionsFetchError/FunctionsRelayError. Это не ошибка нашей логики на
// сервере, запрос туда мог даже не дойти — безопасно повторить один раз.
export function isTransientInvokeError(error: any): boolean {
  return error?.name === "FunctionsFetchError" || error?.name === "FunctionsRelayError";
}
