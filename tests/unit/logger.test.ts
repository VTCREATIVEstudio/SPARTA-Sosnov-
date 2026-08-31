import { afterEach, describe, expect, it, vi } from "vitest";

import { logger } from "@/lib/logger";

describe("logger", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("keeps safe event identifiers and removes sensitive context values", () => {
    const writeLog = vi.spyOn(console, "info").mockImplementation(() => undefined);

    logger.info("foundation.ready", { requestId: "request-1", token: "secret-value" });

    expect(JSON.parse(writeLog.mock.calls[0][0] as string)).toMatchObject({
      context: { requestId: "request-1" },
      event: "foundation.ready",
      level: "info",
    });
  });

  it("redacts dynamic event text", () => {
    const writeLog = vi.spyOn(console, "error").mockImplementation(() => undefined);

    logger.error("request failed?token=secret-value");

    expect(JSON.parse(writeLog.mock.calls[0][0] as string)).toMatchObject({
      event: "redacted_event",
      level: "error",
    });
  });
});
