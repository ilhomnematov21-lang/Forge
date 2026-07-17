const AUTO_TITLE_RE = /^(Тренировка|Workout) .+$/;

export function displayWorkoutTitle(
  title: string | null | undefined,
  startedAt: string | null | undefined,
  ru: boolean,
): string {
  if (!title || !startedAt || !AUTO_TITLE_RE.test(title)) {
    return title ?? (ru ? "Тренировка" : "Workout");
  }
  const locale = ru ? "ru-RU" : "en-US";
  const date = new Date(startedAt).toLocaleDateString(locale, { day: "numeric", month: "long" });
  return `${ru ? "Тренировка" : "Workout"} ${date}`;
}
