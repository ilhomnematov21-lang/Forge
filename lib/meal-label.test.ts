import { mealLabel } from "./meal-label";

describe("mealLabel", () => {
  it.each([
    ["breakfast", "ru", "Завтрак"],
    ["lunch", "ru", "Обед"],
    ["dinner", "ru", "Ужин"],
    ["snack", "ru", "Перекус"],
    ["breakfast", "en", "Breakfast"],
    ["lunch", "en", "Lunch"],
    ["dinner", "en", "Dinner"],
    ["snack", "en", "Snack"],
  ])("mealLabel(%s, %s) === %s", (key, lang, expected) => {
    expect(mealLabel(key, lang)).toBe(expected);
  });

  it("falls back to the raw key for an unknown meal type", () => {
    expect(mealLabel("brunch", "ru")).toBe("brunch");
    expect(mealLabel("brunch", "en")).toBe("brunch");
  });

  it("treats any non-'ru' lang as English", () => {
    expect(mealLabel("lunch", "fr")).toBe("Lunch");
  });
});
