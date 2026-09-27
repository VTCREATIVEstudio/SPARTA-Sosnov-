import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ hasPublicEnvironment: vi.fn(), readMatches: vi.fn() }));

vi.mock("next/cache", () => ({ unstable_cache: (read: () => unknown) => read }));
vi.mock("react", () => ({ cache: (read: () => unknown) => read }));
vi.mock("@/lib/env", () => ({ hasPublicSupabaseEnvironment: mocks.hasPublicEnvironment }));
vi.mock("@/data-access/matches", () => ({ getPublicMatches: mocks.readMatches }));

import { getCachedPublicMatchOverview } from "@/features/matches/matches-cache";

beforeEach(() => {
  mocks.hasPublicEnvironment.mockReturnValue(false);
});

describe("public matches cache state", () => {
  it("returns safe unavailable states without public Supabase configuration", async () => {
    await expect(getCachedPublicMatchOverview()).resolves.toEqual({
      latestResult: { status: "error" },
      nextMatch: { status: "error" },
    });
    expect(mocks.readMatches).not.toHaveBeenCalled();
  });
});
