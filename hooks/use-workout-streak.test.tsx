import { renderHook, waitFor } from "@testing-library/react-native";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { createQueryBuilderMock } from "../lib/test-utils/supabase-query-mock";

const mockGetUser = jest.fn();
const mockFrom = jest.fn();

jest.mock("../lib/supabase", () => ({
  supabase: {
    auth: { getUser: (...args: any[]) => mockGetUser(...args) },
    from: (...args: any[]) => mockFrom(...args),
  },
}));

import { useWorkoutStreak } from "./use-workout-streak";

function createWrapper() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  function Wrapper({ children }: { children: ReactNode }) {
    return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
  }
  return Wrapper;
}

// Relative to the real current time (no fake timers), matching how calcStreak
// itself derives "today" — see lib/achievements.test.ts for the fake-timer variant.
function isoDaysAgo(n: number): string {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return d.toISOString();
}

describe("useWorkoutStreak", () => {
  beforeEach(() => {
    mockGetUser.mockReset();
    mockFrom.mockReset();
  });

  it("fetches recent workout dates and derives the streak via calcStreak", async () => {
    mockGetUser.mockResolvedValue({ data: { user: { id: "user-1" } } });
    mockFrom.mockReturnValue(
      createQueryBuilderMock({
        data: [{ started_at: isoDaysAgo(0) }, { started_at: isoDaysAgo(1) }],
        error: null,
      })
    );

    const { result, unmount } = await renderHook(() => useWorkoutStreak(), { wrapper: createWrapper() });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(mockFrom).toHaveBeenCalledWith("workouts");
    expect(result.current.data).toBe(2);
    unmount();
  });

  it("stays disabled (idle) until a user id is available", async () => {
    mockGetUser.mockResolvedValue({ data: { user: null } });
    mockFrom.mockReturnValue(createQueryBuilderMock({ data: [], error: null }));

    const { result, unmount } = await renderHook(() => useWorkoutStreak(), { wrapper: createWrapper() });

    expect(result.current.fetchStatus).toBe("idle");
    unmount();
  });
});
