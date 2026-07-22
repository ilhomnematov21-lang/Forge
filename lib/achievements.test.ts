import { ACHIEVEMENTS, achievementName, achievementDesc, epley, calcStreak } from "./achievements";

describe("ACHIEVEMENTS data integrity", () => {
  it("has a unique, non-empty key for every achievement", () => {
    const keys = ACHIEVEMENTS.map((a) => a.key);
    expect(keys.every((k) => k.length > 0)).toBe(true);
    expect(new Set(keys).size).toBe(keys.length);
  });

  it("has both ru and en name/description for every achievement", () => {
    for (const a of ACHIEVEMENTS) {
      expect(a.nameRu.length).toBeGreaterThan(0);
      expect(a.nameEn.length).toBeGreaterThan(0);
      expect(a.descRu.length).toBeGreaterThan(0);
      expect(a.descEn.length).toBeGreaterThan(0);
    }
  });
});

describe("achievementName / achievementDesc", () => {
  const a = ACHIEVEMENTS[0];

  it("returns the Russian variant for lang='ru'", () => {
    expect(achievementName(a, "ru")).toBe(a.nameRu);
    expect(achievementDesc(a, "ru")).toBe(a.descRu);
  });

  it("returns the English variant for any other lang", () => {
    expect(achievementName(a, "en")).toBe(a.nameEn);
    expect(achievementDesc(a, "en")).toBe(a.descEn);
  });
});

describe("epley (estimated 1RM)", () => {
  it("returns the raw weight for 0 or negative reps", () => {
    expect(epley(100, 0)).toBe(100);
    expect(epley(100, -1)).toBe(100);
  });

  it("returns the raw weight for exactly 1 rep", () => {
    expect(epley(100, 1)).toBe(100);
  });

  it("applies the Epley formula for reps > 1", () => {
    // 100 * (1 + 10/30) = 133.33... -> rounded to 1 decimal = 133.3
    expect(epley(100, 10)).toBe(133.3);
  });

  it("rounds to one decimal place", () => {
    expect(epley(60, 5)).toBe(Math.round(60 * (1 + 5 / 30) * 10) / 10);
  });
});

describe("calcStreak", () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date("2026-07-15T12:00:00.000Z"));
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  function isoDaysAgo(n: number): string {
    const d = new Date("2026-07-15T12:00:00.000Z");
    d.setDate(d.getDate() - n);
    return d.toISOString();
  }

  it("returns 0 for an empty history", () => {
    expect(calcStreak([])).toBe(0);
  });

  it("counts a single workout today as a streak of 1", () => {
    expect(calcStreak([isoDaysAgo(0)])).toBe(1);
  });

  it("counts consecutive days correctly", () => {
    const dates = [isoDaysAgo(0), isoDaysAgo(1), isoDaysAgo(2)];
    expect(calcStreak(dates)).toBe(3);
  });

  it("still counts yesterday's streak even if today has no workout yet", () => {
    const dates = [isoDaysAgo(1), isoDaysAgo(2), isoDaysAgo(3)];
    expect(calcStreak(dates)).toBe(3);
  });

  it("stops counting at the first gap", () => {
    const dates = [isoDaysAgo(0), isoDaysAgo(1), isoDaysAgo(3)]; // gap at day 2
    expect(calcStreak(dates)).toBe(2);
  });

  it("breaks the streak if there's a gap before today and no workout today", () => {
    const dates = [isoDaysAgo(2), isoDaysAgo(3)]; // nothing today or yesterday
    expect(calcStreak(dates)).toBe(0);
  });

  it("de-duplicates multiple workouts on the same day", () => {
    const today = isoDaysAgo(0);
    const dates = [today, today.replace("12:00", "08:00")];
    expect(calcStreak(dates)).toBe(1);
  });
});
