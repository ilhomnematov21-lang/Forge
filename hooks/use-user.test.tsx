import { renderHook, waitFor } from "@testing-library/react-native";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";

import { useUser } from "./use-user";

const mockGetUser = jest.fn();

jest.mock("../lib/supabase", () => ({
  supabase: { auth: { getUser: (...args: any[]) => mockGetUser(...args) } },
}));

let activeQueryClient: QueryClient | undefined;

function createWrapper() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  activeQueryClient = queryClient;
  function Wrapper({ children }: { children: ReactNode }) {
    return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
  }
  return Wrapper;
}

describe("useUser", () => {
  beforeEach(() => {
    mockGetUser.mockReset();
  });

  afterEach(() => {
    activeQueryClient?.clear();
    activeQueryClient = undefined;
  });

  it("returns the current auth user once resolved", async () => {
    mockGetUser.mockResolvedValue({ data: { user: { id: "user-1", email: "a@x.com" } } });

    const { result, unmount } = await renderHook(() => useUser(), { wrapper: createWrapper() });

    expect(result.current.isLoading).toBe(true);
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toEqual({ id: "user-1", email: "a@x.com" });
    unmount();
  });

  it("resolves to null when nobody is logged in", async () => {
    mockGetUser.mockResolvedValue({ data: { user: null } });

    const { result, unmount } = await renderHook(() => useUser(), { wrapper: createWrapper() });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toBeNull();
    unmount();
  });
});
