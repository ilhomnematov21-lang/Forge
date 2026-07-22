import {
  FOOD_DATABASE,
  CATEGORIES,
  CATEGORIES_EN,
  getDisplayName,
  getDisplayCategory,
  searchLocal,
} from "./food-database";

describe("FOOD_DATABASE integrity", () => {
  it("is non-empty and every item has positive macro fields", () => {
    expect(FOOD_DATABASE.length).toBeGreaterThan(0);
    for (const f of FOOD_DATABASE) {
      expect(f.calories_100g).toBeGreaterThanOrEqual(0);
      expect(f.protein_100g).toBeGreaterThanOrEqual(0);
      expect(f.fat_100g).toBeGreaterThanOrEqual(0);
      expect(f.carbs_100g).toBeGreaterThanOrEqual(0);
      expect(f.name.length).toBeGreaterThan(0);
      expect(f.nameEn.length).toBeGreaterThan(0);
    }
  });

  it("CATEGORIES / CATEGORIES_EN cover every item's category", () => {
    for (const f of FOOD_DATABASE) {
      expect(CATEGORIES).toContain(f.category);
      expect(CATEGORIES_EN).toContain(f.categoryEn);
    }
  });
});

describe("getDisplayName / getDisplayCategory", () => {
  const item = FOOD_DATABASE[0];

  it("returns the Russian name/category by default", () => {
    expect(getDisplayName(item, "ru")).toBe(item.name);
    expect(getDisplayCategory(item, "ru")).toBe(item.category);
  });

  it("returns the English name/category when lang='en'", () => {
    expect(getDisplayName(item, "en")).toBe(item.nameEn);
    expect(getDisplayCategory(item, "en")).toBe(item.categoryEn);
  });
});

describe("searchLocal", () => {
  it("returns the entire database for an empty/whitespace query", () => {
    expect(searchLocal("")).toHaveLength(FOOD_DATABASE.length);
    expect(searchLocal("   ")).toHaveLength(FOOD_DATABASE.length);
  });

  it("matches by Russian name case-insensitively", () => {
    const results = searchLocal("куриная грудка");
    expect(results.length).toBeGreaterThan(0);
    expect(results.every((f) => f.name.toLowerCase().includes("куриная грудка"))).toBe(true);
  });

  it("matches by Russian category (or name containing the query, since search checks both)", () => {
    const results = searchLocal("Молочные");
    expect(results.length).toBeGreaterThan(0);
    expect(results.some((f) => f.category === "Молочные")).toBe(true);
    expect(
      results.every((f) => f.name.toLowerCase().includes("молочные") || f.category === "Молочные")
    ).toBe(true);
  });

  it("matches by English name/category only when lang='en'", () => {
    const resultsEn = searchLocal("chicken breast", "en");
    expect(resultsEn.length).toBeGreaterThan(0);
    expect(resultsEn.every((f) => f.nameEn.toLowerCase().includes("chicken breast"))).toBe(true);

    // Same query against the Russian fields (default lang) should find nothing.
    const resultsRu = searchLocal("chicken breast");
    expect(resultsRu).toHaveLength(0);
  });

  it("returns an empty array when nothing matches", () => {
    expect(searchLocal("zzz_not_a_real_food_zzz")).toHaveLength(0);
  });
});
