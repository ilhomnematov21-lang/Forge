const RU: Record<string, string> = {
  breakfast: "Завтрак",
  lunch:     "Обед",
  dinner:    "Ужин",
  snack:     "Перекус",
};
const EN: Record<string, string> = {
  breakfast: "Breakfast",
  lunch:     "Lunch",
  dinner:    "Dinner",
  snack:     "Snack",
};

export function mealLabel(key: string, lang: string): string {
  return lang === "ru" ? (RU[key] ?? key) : (EN[key] ?? key);
}
