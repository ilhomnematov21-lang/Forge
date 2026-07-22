import { renderHook, waitFor } from "@testing-library/react-native";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { createQueryBuilderMock } from "../lib/test-utils/supabase-query-mock";

import { useAiRemaining } from "./use-ai-remaining";

const mockGetUser = jest.fn();
const mockFrom = jest.fn();

jest.mock("../lib/supabase", () => ({
  supabase: {
    auth: { getUser: (...args: any[]) => mockGetUser(...args) },
    from: (...args: any[]) => mockFrom(...args),
  },
}));

function createWrapper() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  function Wrapper({ children }: { children: ReactNode }) {
    return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
  }
  return Wrapper;
}

describe("useAiRemaining", () => {
  beforeEach(() => {
    mockGetUser.mockReset();
    mockFrom.mockReset();
  });

  it("returns limit minus today's usage count once loaded", async () => {
    mockGetUser.mockResolvedValue({ data: { user: { id: "user-1" } } });
    mockFrom.mockReturnValue(createQueryBuilderMock({ data: null, error: null, count: 3 } as any));

    const { result, unmount } = await renderHook(() => useAiRemaining("ai-coach", 5), { wrapper: createWrapper() });

    await waitFor(() => expect(result.current.remaining).toBe(2));
    unmount();
  });

  it("defaults to the full limit before the query resolves", async () => {
    // getUser() пусть остаётся в pending — иначе к моменту assert'а вся цепочка
    // (useUser → ai_usage query) успевает разрешиться и мы никогда не увидим
    // дефолтное значение до загрузки.
    let resolveGetUser: (v: { data: { user: { id: string } } }) => void;
    mockGetUser.mockReturnValue(new Promise((resolve) => { resolveGetUser = resolve; }));
    mockFrom.mockReturnValue(createQueryBuilderMock({ data: null, error: null, count: 3 } as any));

    const { result, unmount } = await renderHook(() => useAiRemaining("ai-coach", 5), { wrapper: createWrapper() });

    expect(result.current.remaining).toBe(5);
    resolveGetUser!({ data: { user: { id: "user-1" } } });
    unmount();
  });

  it("never goes below 0 even if usage exceeds the limit", async () => {
    mockGetUser.mockResolvedValue({ data: { user: { id: "user-1" } } });
    mockFrom.mockReturnValue(createQueryBuilderMock({ data: null, error: null, count: 99 } as any));

    const { result, unmount } = await renderHook(() => useAiRemaining("ai-coach", 5), { wrapper: createWrapper() });

    await waitFor(() => expect(result.current.remaining).toBe(0));
    unmount();
  });
});
