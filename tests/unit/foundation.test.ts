import { describe, expect, it } from "vitest";

import { getFoundationStatus } from "@/lib/foundation";

describe("getFoundationStatus", () => {
  it("returns the deterministic foundation status", () => {
    expect(getFoundationStatus()).toBe("Foundation ready");
  });
});
