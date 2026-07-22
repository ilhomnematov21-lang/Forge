import { PROGRAMS } from "./programs-data";

describe("PROGRAMS data integrity", () => {
  it("is non-empty and every program has both ru/en text fields", () => {
    expect(PROGRAMS.length).toBeGreaterThan(0);
    for (const p of PROGRAMS) {
      expect(p.name.length).toBeGreaterThan(0);
      expect(p.nameEn.length).toBeGreaterThan(0);
      expect(p.subtitle.length).toBeGreaterThan(0);
      expect(p.subtitleEn.length).toBeGreaterThan(0);
      expect(p.description.length).toBeGreaterThan(0);
      expect(p.descriptionEn.length).toBeGreaterThan(0);
      expect(p.muscles.length).toBe(p.musclesEn.length);
    }
  });

  it("has unique ids", () => {
    const ids = PROGRAMS.map((p) => p.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("has sane numeric ranges for days/difficulty/sessionsPerWeek", () => {
    for (const p of PROGRAMS) {
      expect(p.days).toBeGreaterThan(0);
      expect(p.difficulty).toBeGreaterThanOrEqual(1);
      expect(p.difficulty).toBeLessThanOrEqual(5);
      expect(p.sessionsPerWeek).toBeGreaterThan(0);
      expect(p.sessionsPerWeek).toBeLessThanOrEqual(7);
    }
  });
});
