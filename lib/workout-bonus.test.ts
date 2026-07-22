import { createQueryBuilderMock } from "./test-utils/supabase-query-mock";

import { computeWorkoutBonus } from "./workout-bonus";

const mockFrom = jest.fn();

jest.mock("./supabase", () => ({
  supabase: { from: (...args: any[]) => mockFrom(...args) },
}));

function mockTables(opts: {
  workouts: { id: string; duration_seconds: number | null }[];
  weRows?: { id: string; exercises: { muscle_group: string } | null }[];
  completedSets?: number;
}) {
  const weRows = opts.weRows ?? [];
  const completedSets = opts.completedSets ?? 0;
  mockFrom.mockImplementation((table: string) => {
    if (table === "workouts") {
      return createQueryBuilderMock({ data: opts.workouts, error: null });
    }
    if (table === "workout_exercises") {
      return createQueryBuilderMock({ data: weRows, error: null });
    }
    if (table === "workout_sets") {
      return createQueryBuilderMock({
        data: Array.from({ length: completedSets }, () => ({ completed: true })),
        error: null,
      });
    }
    throw new Error(`unexpected table ${table}`);
  });
}

describe("computeWorkoutBonus", () => {
  beforeEach(() => {
    mockFrom.mockReset();
  });

  it("returns null when there are no finished workouts today", async () => {
    mockTables({ workouts: [] });
    expect(await computeWorkoutBonus("user-1")).toBeNull();
  });

  it("computes bonus kcal/protein from duration and completed sets", async () => {
    mockTables({
      workouts: [{ id: "w1", duration_seconds: 1800 }], // 30 min
      weRows: [
        { id: "we1", exercises: { muscle_group: "Грудь" } },
        { id: "we2", exercises: { muscle_group: "Ноги" } },
      ],
      completedSets: 10,
    });

    const bonus = await computeWorkoutBonus("user-1");

    // rawKcal = floor(30*5 + 10*3) = 180
    expect(bonus).toEqual({
      bonusKcal: 180,
      bonusProtein: 7, // round(180 * 0.0375) = round(6.75)
      explanation: "Грудь, Ноги · 30 мин",
      muscles: ["Грудь", "Ноги"],
      workoutCount: 1,
      totalMinutes: 30,
      completedSets: 10,
    });
  });

  it("floors the bonus at MIN_BONUS_KCAL (100) for a short/light session", async () => {
    mockTables({
      workouts: [{ id: "w1", duration_seconds: 60 }], // 1 min
      weRows: [],
      completedSets: 0,
    });

    const bonus = await computeWorkoutBonus("user-1");
    expect(bonus?.bonusKcal).toBe(100);
    expect(bonus?.explanation).toBe("Силовая · 1 мин");
  });

  it("caps the bonus at MAX_BONUS_KCAL (600) for a very long/heavy session", async () => {
    mockTables({
      workouts: [{ id: "w1", duration_seconds: 3600 * 3 }], // 180 min
      weRows: [{ id: "we1", exercises: { muscle_group: "Спина" } }],
      completedSets: 50,
    });

    const bonus = await computeWorkoutBonus("user-1");
    // rawKcal = floor(180*5 + 50*3) = 1050, capped to 600
    expect(bonus?.bonusKcal).toBe(600);
  });

  it("skips the workout_sets query entirely when there are no workout_exercises rows", async () => {
    mockTables({
      workouts: [{ id: "w1", duration_seconds: 600 }],
      weRows: [],
    });

    await computeWorkoutBonus("user-1");

    expect(mockFrom).not.toHaveBeenCalledWith("workout_sets");
  });
});
