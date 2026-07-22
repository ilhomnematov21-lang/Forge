import { createQueryBuilderMock } from "./test-utils/supabase-query-mock";

import { track } from "./track";

const mockGetUser = jest.fn();
const mockFrom = jest.fn();

jest.mock("./supabase", () => ({
  supabase: {
    auth: { getUser: (...args: any[]) => mockGetUser(...args) },
    from: (...args: any[]) => mockFrom(...args),
  },
}));

describe("track", () => {
  beforeEach(() => {
    mockGetUser.mockReset();
    mockFrom.mockReset();
  });

  it("inserts an analytics event for the current user", async () => {
    mockGetUser.mockResolvedValue({ data: { user: { id: "user-1" } } });
    const insertMock = jest.fn(() => createQueryBuilderMock({ data: null, error: null }));
    mockFrom.mockReturnValue({ insert: insertMock });

    await track("app_open", { source: "cold_start" });

    expect(mockFrom).toHaveBeenCalledWith("analytics_events");
    expect(insertMock).toHaveBeenCalledWith({
      user_id: "user-1",
      event: "app_open",
      meta: { source: "cold_start" },
    });
  });

  it("does nothing when there is no logged-in user", async () => {
    mockGetUser.mockResolvedValue({ data: { user: null } });

    await track("app_open");

    expect(mockFrom).not.toHaveBeenCalled();
  });

  it("swallows errors instead of throwing (fire-and-forget)", async () => {
    mockGetUser.mockRejectedValue(new Error("network down"));

    await expect(track("app_open")).resolves.toBeUndefined();
  });
});
