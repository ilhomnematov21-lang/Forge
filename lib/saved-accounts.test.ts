import { Platform } from "react-native";

jest.mock("expo-secure-store", () => ({
  getItemAsync: jest.fn(),
  setItemAsync: jest.fn(),
}));

import * as SecureStore from "expo-secure-store";
import { getSavedAccounts, saveAccount, removeAccount } from "./saved-accounts";

const mockGetItemAsync = SecureStore.getItemAsync as jest.Mock;
const mockSetItemAsync = SecureStore.setItemAsync as jest.Mock;

describe("saved-accounts (native, SecureStore)", () => {
  const originalOS = Platform.OS;

  beforeEach(() => {
    (Platform as any).OS = "ios";
    mockGetItemAsync.mockReset();
    mockSetItemAsync.mockReset();
  });

  afterAll(() => {
    (Platform as any).OS = originalOS;
  });

  it("returns an empty array when nothing is stored", async () => {
    mockGetItemAsync.mockResolvedValue(null);
    expect(await getSavedAccounts()).toEqual([]);
  });

  it("returns an empty array (not a throw) when the stored value is malformed JSON", async () => {
    mockGetItemAsync.mockResolvedValue("{not json");
    expect(await getSavedAccounts()).toEqual([]);
  });

  it("saveAccount prepends the new email and persists via SecureStore", async () => {
    mockGetItemAsync.mockResolvedValue(JSON.stringify(["b@x.com"]));
    await saveAccount("a@x.com");
    expect(mockSetItemAsync).toHaveBeenCalledWith(
      "saved_accounts_v1",
      JSON.stringify(["a@x.com", "b@x.com"])
    );
  });

  it("saveAccount de-duplicates an already-saved email by moving it to the front", async () => {
    mockGetItemAsync.mockResolvedValue(JSON.stringify(["a@x.com", "b@x.com"]));
    await saveAccount("b@x.com");
    expect(mockSetItemAsync).toHaveBeenCalledWith(
      "saved_accounts_v1",
      JSON.stringify(["b@x.com", "a@x.com"])
    );
  });

  it("saveAccount caps the list at 3 entries", async () => {
    mockGetItemAsync.mockResolvedValue(JSON.stringify(["b@x.com", "c@x.com", "d@x.com"]));
    await saveAccount("a@x.com");
    expect(mockSetItemAsync).toHaveBeenCalledWith(
      "saved_accounts_v1",
      JSON.stringify(["a@x.com", "b@x.com", "c@x.com"])
    );
  });

  it("removeAccount filters the given email out", async () => {
    mockGetItemAsync.mockResolvedValue(JSON.stringify(["a@x.com", "b@x.com"]));
    await removeAccount("a@x.com");
    expect(mockSetItemAsync).toHaveBeenCalledWith(
      "saved_accounts_v1",
      JSON.stringify(["b@x.com"])
    );
  });
});

describe("saved-accounts (web, localStorage)", () => {
  const originalOS = Platform.OS;
  let store: Record<string, string>;

  beforeEach(() => {
    (Platform as any).OS = "web";
    store = {};
    (globalThis as any).localStorage = {
      getItem: jest.fn((k: string) => store[k] ?? null),
      setItem: jest.fn((k: string, v: string) => { store[k] = v; }),
    };
  });

  afterAll(() => {
    (Platform as any).OS = originalOS;
    delete (globalThis as any).localStorage;
  });

  it("reads/writes through localStorage instead of SecureStore", async () => {
    await saveAccount("web@x.com");
    expect(store["saved_accounts_v1"]).toBe(JSON.stringify(["web@x.com"]));
    expect(await getSavedAccounts()).toEqual(["web@x.com"]);
  });
});
