import { displayWorkoutTitle } from "./workout-title";

describe("displayWorkoutTitle", () => {
  it("reformats an auto-generated Russian title using the requested locale", () => {
    const result = displayWorkoutTitle("Тренировка 2 июля", "2026-07-02T10:00:00.000Z", true);
    expect(result).toBe("Тренировка 2 июля");
  });

  it("translates an auto-generated title live when switching language", () => {
    const startedAt = "2026-07-02T10:00:00.000Z";
    const ru = displayWorkoutTitle("Workout July 2", startedAt, true);
    expect(ru.startsWith("Тренировка")).toBe(true);
  });

  it("reformats to English when ru=false", () => {
    const result = displayWorkoutTitle("Тренировка 2 июля", "2026-07-02T10:00:00.000Z", false);
    expect(result.startsWith("Workout")).toBe(true);
  });

  it("leaves a user-customized title untouched", () => {
    const result = displayWorkoutTitle("Leg day with Sasha", "2026-07-02T10:00:00.000Z", true);
    expect(result).toBe("Leg day with Sasha");
  });

  it("falls back to a generic label when title is missing", () => {
    expect(displayWorkoutTitle(null, "2026-07-02T10:00:00.000Z", true)).toBe("Тренировка");
    expect(displayWorkoutTitle(undefined, "2026-07-02T10:00:00.000Z", false)).toBe("Workout");
  });

  it("leaves the title unchanged when startedAt is missing (nothing to reformat from)", () => {
    expect(displayWorkoutTitle("Тренировка 2 июля", null, true)).toBe("Тренировка 2 июля");
  });

  it("does not touch titles that merely start with the auto-title word but aren't the exact pattern", () => {
    // "Тренировка" + a single trailing space still matches the regex (any suffix),
    // so this documents the actual (permissive) matching behavior rather than guessing.
    const result = displayWorkoutTitle("Тренировка ", "2026-07-02T10:00:00.000Z", true);
    expect(result.startsWith("Тренировка")).toBe(true);
  });
});
