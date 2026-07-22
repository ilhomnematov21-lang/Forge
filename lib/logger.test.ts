import { logger } from "./logger";

describe("logger", () => {
  let logSpy: jest.SpyInstance;
  let warnSpy: jest.SpyInstance;
  let errorSpy: jest.SpyInstance;

  beforeEach(() => {
    logSpy   = jest.spyOn(console, "log").mockImplementation(() => {});
    warnSpy  = jest.spyOn(console, "warn").mockImplementation(() => {});
    errorSpy = jest.spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => {
    logSpy.mockRestore();
    warnSpy.mockRestore();
    errorSpy.mockRestore();
  });

  it("routes debug/info through console.log as structured JSON", () => {
    logger.debug("tag", "hello");
    logger.info("tag", "world");
    expect(logSpy).toHaveBeenCalledTimes(2);

    const entry = JSON.parse(logSpy.mock.calls[0][0]);
    expect(entry).toMatchObject({ level: "debug", tag: "tag", message: "hello" });
    expect(typeof entry.ts).toBe("string");
  });

  it("routes warn through console.warn", () => {
    logger.warn("tag", "careful");
    expect(warnSpy).toHaveBeenCalledTimes(1);
    const entry = JSON.parse(warnSpy.mock.calls[0][0]);
    expect(entry).toMatchObject({ level: "warn", tag: "tag", message: "careful" });
  });

  it("routes error through console.error and includes meta", () => {
    logger.error("tag", "broke", undefined, { userId: "u1" });
    expect(errorSpy).toHaveBeenCalledTimes(1);
    const entry = JSON.parse(errorSpy.mock.calls[0][0]);
    expect(entry).toMatchObject({ level: "error", tag: "tag", message: "broke", meta: { userId: "u1" } });
  });

  it("serializes an Error instance with name/message/stack", () => {
    logger.error("tag", "failed", new TypeError("bad input"));
    const entry = JSON.parse(errorSpy.mock.calls[0][0]);
    expect(entry.error).toMatchObject({ name: "TypeError", message: "bad input" });
    expect(typeof entry.error.stack).toBe("string");
  });

  it("serializes a non-Error thrown value", () => {
    logger.error("tag", "failed", "just a string");
    const entry = JSON.parse(errorSpy.mock.calls[0][0]);
    expect(entry.error).toEqual({ name: "UnknownError", message: "just a string" });
  });

  it("omits the error field entirely when no error is passed", () => {
    logger.error("tag", "failed");
    const entry = JSON.parse(errorSpy.mock.calls[0][0]);
    expect(entry).not.toHaveProperty("error");
  });

  it("omits the meta field entirely when no meta is passed", () => {
    logger.warn("tag", "no meta here");
    const entry = JSON.parse(warnSpy.mock.calls[0][0]);
    expect(entry).not.toHaveProperty("meta");
  });
});
