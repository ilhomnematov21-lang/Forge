import { createQueryBuilderMock } from "./test-utils/supabase-query-mock";

import { upsertSharedFood, searchSharedFoods, getPopularSharedFoods } from "./shared-foods";

const mockGetUser = jest.fn();
const mockFrom = jest.fn();

jest.mock("./supabase", () => ({
  supabase: {
    auth: { getUser: (...args: any[]) => mockGetUser(...args) },
    from: (...args: any[]) => mockFrom(...args),
  },
}));

const product = {
  name: "Куриная грудка",
  calories_100g: 165,
  protein_100g: 31,
  fat_100g: 3.6,
  carbs_100g: 0,
};

describe("upsertSharedFood", () => {
  beforeEach(() => {
    mockGetUser.mockReset();
    mockFrom.mockReset();
  });

  it("increments use_count when the food already exists", async () => {
    const selectBuilder = createQueryBuilderMock({
      data: { id: "food-1", use_count: 4 },
      error: null,
    });
    const updateBuilder = createQueryBuilderMock({ data: null, error: null });
    mockFrom.mockReturnValueOnce(selectBuilder).mockReturnValueOnce(updateBuilder);

    await upsertSharedFood(product);

    expect(selectBuilder.ilike).toHaveBeenCalledWith("name", "Куриная грудка");
    expect(updateBuilder.update).toHaveBeenCalledWith({ use_count: 5 });
    expect(updateBuilder.eq).toHaveBeenCalledWith("id", "food-1");
  });

  it("inserts a new row when the food does not exist", async () => {
    const selectBuilder = createQueryBuilderMock({ data: null, error: null });
    const insertBuilder = createQueryBuilderMock({ data: null, error: null });
    mockFrom.mockReturnValueOnce(selectBuilder).mockReturnValueOnce(insertBuilder);
    mockGetUser.mockResolvedValue({ data: { user: { id: "user-1" } } });

    await upsertSharedFood(product);

    expect(insertBuilder.insert).toHaveBeenCalledWith({
      name: "Куриная грудка",
      calories_100g: 165,
      protein_100g: 31,
      fat_100g: 3.6,
      carbs_100g: 0,
      category: "",
      added_by: "user-1",
      use_count: 1,
    });
  });

  it("swallows errors instead of throwing", async () => {
    mockFrom.mockImplementation(() => {
      throw new Error("network down");
    });
    await expect(upsertSharedFood(product)).resolves.toBeUndefined();
  });
});

describe("searchSharedFoods", () => {
  beforeEach(() => {
    mockFrom.mockReset();
  });

  it("maps rows and defaults missing macro fields to 0", async () => {
    const builder = createQueryBuilderMock({
      data: [{ name: "Рис", calories_100g: 130, protein_100g: null, fat_100g: null, carbs_100g: 28 }],
      error: null,
    });
    mockFrom.mockReturnValue(builder);

    const results = await searchSharedFoods("рис");

    expect(builder.ilike).toHaveBeenCalledWith("name", "%рис%");
    expect(results).toEqual([
      { name: "Рис", calories_100g: 130, protein_100g: 0, fat_100g: 0, carbs_100g: 28 },
    ]);
  });

  it("returns an empty array when there is no data", async () => {
    mockFrom.mockReturnValue(createQueryBuilderMock({ data: null, error: null }));
    expect(await searchSharedFoods("zzz")).toEqual([]);
  });
});

describe("getPopularSharedFoods", () => {
  beforeEach(() => {
    mockFrom.mockReset();
  });

  it("orders by use_count descending and applies the given limit", async () => {
    const builder = createQueryBuilderMock({ data: [], error: null });
    mockFrom.mockReturnValue(builder);

    await getPopularSharedFoods(5);

    expect(builder.order).toHaveBeenCalledWith("use_count", { ascending: false });
    expect(builder.limit).toHaveBeenCalledWith(5);
  });

  it("defaults the limit to 15", async () => {
    const builder = createQueryBuilderMock({ data: [], error: null });
    mockFrom.mockReturnValue(builder);

    await getPopularSharedFoods();

    expect(builder.limit).toHaveBeenCalledWith(15);
  });
});
