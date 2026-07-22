import { T, translate, TKey } from "./translations";

describe("translation dictionary integrity", () => {
  it("has an identical key set in ru and en (no missing translations)", () => {
    const ruKeys = Object.keys(T.ru).sort();
    const enKeys = Object.keys(T.en).sort();
    expect(enKeys).toEqual(ruKeys);
  });

  it("has a non-empty string for every key in both languages", () => {
    for (const key of Object.keys(T.ru)) {
      expect(typeof (T.ru as Record<string, string>)[key]).toBe("string");
      expect((T.ru as Record<string, string>)[key].length).toBeGreaterThan(0);
      expect(typeof (T.en as Record<string, string>)[key]).toBe("string");
      expect((T.en as Record<string, string>)[key].length).toBeGreaterThan(0);
    }
  });
});

describe("translate", () => {
  it("returns the Russian string for lang='ru'", () => {
    expect(translate("ru", "tab.home")).toBe(T.ru["tab.home"]);
  });

  it("returns the English string for lang='en'", () => {
    expect(translate("en", "tab.home")).toBe(T.en["tab.home"]);
  });

  it("falls back to the Russian string, then the raw key, for an unknown key", () => {
    // Cast needed since TKey is a closed union; this simulates a stale/removed key
    // reference — the exact scenario the fallback chain in `translate` guards against.
    const unknownKey = "this.key.does.not.exist" as unknown as TKey;
    expect(translate("en", unknownKey)).toBe("this.key.does.not.exist");
    expect(translate("ru", unknownKey)).toBe("this.key.does.not.exist");
  });
});
