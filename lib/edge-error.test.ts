import { edgeErrorBody, isTransientInvokeError } from "./edge-error";

describe("edgeErrorBody", () => {
  it("extracts the JSON body from error.context when present", async () => {
    const error = {
      context: {
        json: async () => ({ error: "daily_limit", limit: 5 }),
        clone() { return this; },
      },
    };
    await expect(edgeErrorBody(error)).resolves.toEqual({ error: "daily_limit", limit: 5 });
  });

  it("returns null when context has no json() method", async () => {
    await expect(edgeErrorBody({ context: {} })).resolves.toBeNull();
  });

  it("returns null when context is missing entirely", async () => {
    await expect(edgeErrorBody({})).resolves.toBeNull();
    await expect(edgeErrorBody(null)).resolves.toBeNull();
    await expect(edgeErrorBody(undefined)).resolves.toBeNull();
  });

  it("returns null instead of throwing when the body isn't valid JSON", async () => {
    const error = {
      context: {
        json: async () => { throw new SyntaxError("Unexpected token"); },
        clone() { return this; },
      },
    };
    await expect(edgeErrorBody(error)).resolves.toBeNull();
  });

  it("returns null when clone() itself throws (body already consumed)", async () => {
    const error = {
      context: {
        json: async () => ({ error: "x" }),
        clone() { throw new Error("body already read"); },
      },
    };
    await expect(edgeErrorBody(error)).resolves.toBeNull();
  });
});

describe("isTransientInvokeError", () => {
  it("recognizes FunctionsFetchError as transient", () => {
    expect(isTransientInvokeError({ name: "FunctionsFetchError" })).toBe(true);
  });

  it("recognizes FunctionsRelayError as transient", () => {
    expect(isTransientInvokeError({ name: "FunctionsRelayError" })).toBe(true);
  });

  it("does not treat a normal application error (e.g. FunctionsHttpError) as transient", () => {
    expect(isTransientInvokeError({ name: "FunctionsHttpError" })).toBe(false);
  });

  it("handles missing/malformed error objects safely", () => {
    expect(isTransientInvokeError(null)).toBe(false);
    expect(isTransientInvokeError(undefined)).toBe(false);
    expect(isTransientInvokeError({})).toBe(false);
  });
});
