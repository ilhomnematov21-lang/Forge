import {
  EXERCISES,
  MUSCLE_GROUP_EN,
  MUSCLE_GROUP_CONFIG,
  getExerciseByName,
  getExercisesByGroup,
  getVideoSearchUrl,
} from "./exercise-data";

describe("EXERCISES data integrity", () => {
  it("is non-empty and every exercise has both ru/en name and description", () => {
    expect(EXERCISES.length).toBeGreaterThan(0);
    for (const e of EXERCISES) {
      expect(e.name.length).toBeGreaterThan(0);
      expect(e.nameEn.length).toBeGreaterThan(0);
      expect(e.description.length).toBeGreaterThan(0);
      expect(e.descriptionEn.length).toBeGreaterThan(0);
      expect(e.tips.length).toBeGreaterThan(0);
      expect(e.tipsEn.length).toBe(e.tips.length);
      expect(e.defaultSets).toBeGreaterThan(0);
    }
  });

  it("has a muscleGroup that exists in both MUSCLE_GROUP_EN and MUSCLE_GROUP_CONFIG", () => {
    for (const e of EXERCISES) {
      expect(MUSCLE_GROUP_EN[e.muscleGroup]).toBeDefined();
      expect(MUSCLE_GROUP_CONFIG[e.muscleGroup]).toBeDefined();
    }
  });

  it("has unique exercise names", () => {
    const names = EXERCISES.map((e) => e.name);
    expect(new Set(names).size).toBe(names.length);
  });
});

describe("getExerciseByName", () => {
  it("finds an exercise by its Russian name", () => {
    const target = EXERCISES[0];
    expect(getExerciseByName(target.name)).toBe(target);
  });

  it("finds an exercise by its English name", () => {
    const target = EXERCISES[0];
    expect(getExerciseByName(target.nameEn)).toBe(target);
  });

  it("returns undefined for an unknown name", () => {
    expect(getExerciseByName("not a real exercise")).toBeUndefined();
  });
});

describe("getExercisesByGroup", () => {
  it("returns only exercises matching the given muscle group", () => {
    const group = EXERCISES[0].muscleGroup;
    const results = getExercisesByGroup(group);
    expect(results.length).toBeGreaterThan(0);
    expect(results.every((e) => e.muscleGroup === group)).toBe(true);
  });

  it("returns an empty array for an unknown group", () => {
    expect(getExercisesByGroup("Not A Group")).toHaveLength(0);
  });
});

describe("getVideoSearchUrl", () => {
  it("builds a YouTube search URL with the query URI-encoded", () => {
    expect(getVideoSearchUrl("bench press form")).toBe(
      "https://www.youtube.com/results?search_query=bench%20press%20form"
    );
  });
});
