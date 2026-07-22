// Структурированное логирование без внешнего сервиса (Sentry и т.п.) —
// решение из код-ревью: писать логи в консоль (Metro/adb logcat/Xcode
// console) единым JSON-форматом, чтобы их можно было парсить/грепать,
// вместо разрозненных console.log/console.error без структуры.
type LogLevel = "debug" | "info" | "warn" | "error";
type LogMeta = Record<string, unknown>;

function serializeError(error: unknown): { name: string; message: string; stack?: string } | undefined {
  if (error === undefined) return undefined;
  if (error instanceof Error) {
    return { name: error.name, message: error.message, stack: error.stack };
  }
  return { name: "UnknownError", message: String(error) };
}

function emit(level: LogLevel, tag: string, message: string, meta?: LogMeta, error?: unknown) {
  const entry = {
    ts:    new Date().toISOString(),
    level,
    tag,
    message,
    ...(meta  ? { meta } : {}),
    ...(error !== undefined ? { error: serializeError(error) } : {}),
  };
  const line = JSON.stringify(entry);
  if (level === "error")      console.error(line);
  else if (level === "warn")  console.warn(line);
  else                        console.log(line);
}

export const logger = {
  debug: (tag: string, message: string, meta?: LogMeta) => emit("debug", tag, message, meta),
  info:  (tag: string, message: string, meta?: LogMeta) => emit("info",  tag, message, meta),
  warn:  (tag: string, message: string, meta?: LogMeta) => emit("warn",  tag, message, meta),
  error: (tag: string, message: string, error?: unknown, meta?: LogMeta) => emit("error", tag, message, meta, error),
};
