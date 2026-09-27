import { beforeEach, describe, expect, it, vi } from "vitest";

import { ApplicationError } from "@/lib/application/errors";

const mocks = vi.hoisted(() => ({
  hasPublicEnvironment: vi.fn(),
  readMatchBySlug: vi.fn(),
  readMatches: vi.fn(),
}));

vi.mock("next/cache", () => ({ unstable_cache: (read: () => unknown) => read }));
vi.mock("react", () => ({ cache: (read: () => unknown) => read }));
vi.mock("@/lib/env", () => ({ hasPublicSupabaseEnvironment: mocks.hasPublicEnvironment }));
vi.mock("@/data-access/matches", () => ({
  getPublicMatchBySlug: mocks.readMatchBySlug,
  getPublicMatches: mocks.readMatches,
}));

import {
  getCachedPublicMatchOverview,
  getPublicMatchState,
} from "@/features/matches/matches-cache";

beforeEach(() => {
  mocks.hasPublicEnvironment.mockReturnValue(false);
});

describe("public matches cache state", () => {
  it("returns safe unavailable states without public Supabase configuration", async () => {
    await expect(getCachedPublicMatchOverview()).resolves.toEqual({
      latestResult: { status: "error" },
      nextMatch: { status: "error" },
    });
    await expect(getPublicMatchState("sparta-sosnova-souper")).resolves.toEqual({
      status: "error",
    });
    expect(mocks.readMatches).not.toHaveBeenCalled();
    expect(mocks.readMatchBySlug).not.toHaveBeenCalled();
  });

  it("preserves real not-found and hides unexpected data failures", async () => {
    mocks.hasPublicEnvironment.mockReturnValue(true);
    mocks.readMatchBySlug.mockRejectedValueOnce(new ApplicationError("NOT_FOUND", "hidden"));
    await expect(getPublicMatchState("sparta-sosnova-souper")).resolves.toEqual({
      status: "not-found",
    });

    mocks.readMatchBySlug.mockRejectedValueOnce(new Error("database detail"));
    await expect(getPublicMatchState("sparta-sosnova-souper")).resolves.toEqual({
      status: "error",
    });
  });
});
