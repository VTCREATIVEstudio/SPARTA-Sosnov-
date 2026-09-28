import { beforeEach, describe, expect, it, vi } from "vitest";

import { ApplicationError } from "@/lib/application/errors";
import { slugSchema } from "@/lib/application/contracts";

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
  matchSlugSchema: slugSchema.refine((slug) => slug !== "archiv"),
}));

import {
  getCachedPublicMatchOverview,
  getPublicMatchArchiveState,
  getPublicMatchState,
} from "@/features/matches/matches-cache";

beforeEach(() => {
  vi.clearAllMocks();
  mocks.hasPublicEnvironment.mockReturnValue(false);
});

describe("public matches cache state", () => {
  it("returns safe unavailable states without public Supabase configuration", async () => {
    await expect(getCachedPublicMatchOverview()).resolves.toEqual({
      recentResults: { status: "error" },
      upcomingMatches: { status: "error" },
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

  it("queries the archive server-side with bounded descending pages and a historical cutoff", async () => {
    mocks.hasPublicEnvironment.mockReturnValue(true);
    mocks.readMatches.mockResolvedValue({
      items: [],
      page: 2,
      pageSize: 20,
      total: 0,
      totalPages: 0,
    });

    await expect(getPublicMatchArchiveState("2")).resolves.toMatchObject({
      page: 2,
      status: "out-of-range",
      totalPages: 0,
    });
    expect(mocks.readMatches).toHaveBeenCalledOnce();
    expect(mocks.readMatches).toHaveBeenCalledWith({
      page: 2,
      pageSize: 20,
      sortDirection: "desc",
      to: expect.stringMatching(/^\d{4}-\d\d-\d\dT.*Z$/),
    });
  });

  it("does not query for invalid pages and maps missing configuration to error", async () => {
    mocks.hasPublicEnvironment.mockReturnValue(true);
    await expect(getPublicMatchArchiveState("invalid")).resolves.toEqual({
      status: "invalid-page",
    });
    expect(mocks.readMatches).not.toHaveBeenCalled();

    mocks.hasPublicEnvironment.mockReturnValue(false);
    await expect(getPublicMatchArchiveState("1")).resolves.toEqual({ status: "error" });
    expect(mocks.readMatches).not.toHaveBeenCalled();
  });
});
