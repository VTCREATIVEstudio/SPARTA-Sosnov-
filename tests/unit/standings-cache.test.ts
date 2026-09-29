import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  buildState: vi.fn(),
  cacheEntries: [] as Map<string, unknown>[],
  context: vi.fn(),
  env: vi.fn(),
  rows: vi.fn(),
}));

vi.mock("next/cache", () => ({
  unstable_cache: (read: (...args: unknown[]) => Promise<unknown>) => {
    const entries = new Map<string, unknown>();
    mocks.cacheEntries.push(entries);
    return async (...args: unknown[]) => {
      const key = JSON.stringify(args);
      if (entries.has(key)) return entries.get(key);
      const result = await read(...args);
      entries.set(key, result);
      return result;
    };
  },
}));
vi.mock("react", () => ({ cache: (read: (...args: unknown[]) => unknown) => read }));
vi.mock("@/lib/env", () => ({ hasPublicSupabaseEnvironment: mocks.env }));
vi.mock("@/features/standings/standings-data", () => ({
  buildPublicStandingsState: mocks.buildState,
  loadPublicStandingsContext: mocks.context,
  loadPublicStandingsRows: mocks.rows,
  readPublicStandings: async (read: () => Promise<unknown>) => {
    try {
      return await read();
    } catch {
      return { status: "error" };
    }
  },
}));

import {
  getPublicStandingsState,
  getPublicStatisticsState,
  getPublicStandingsSitemapSlugs,
} from "@/features/standings/standings-cache";

const edition = {
  id: "11111111-1111-4111-8111-111111111111",
  displayName: "MACRON 8. liga — Českolipská",
  slug: "macron-8-liga",
  seasonName: "2026/27",
};
const context = { editions: [edition], teamSeasonIds: [] };
const readyState = {
  status: "ready",
  data: {
    competitionName: edition.displayName,
    competitionSlug: edition.slug,
    editions: [{ displayName: edition.displayName, slug: edition.slug }],
    seasonName: edition.seasonName,
    standings: [],
  },
};

beforeEach(() => {
  vi.clearAllMocks();
  for (const entries of mocks.cacheEntries) entries.clear();
  mocks.env.mockReturnValue(true);
  mocks.context.mockResolvedValue(context);
  mocks.rows.mockResolvedValue([]);
  mocks.buildState.mockResolvedValue(readyState);
});

describe("public standings cache boundary", () => {
  it("returns generic error states when the public Supabase environment is missing", async () => {
    mocks.env.mockReturnValue(false);

    await expect(getPublicStandingsState()).resolves.toEqual({ status: "error" });
    await expect(getPublicStatisticsState()).resolves.toEqual({ status: "error" });
    expect(mocks.context).not.toHaveBeenCalled();
  });

  it("validates a known slug before requesting and caching that edition's rows", async () => {
    await expect(getPublicStandingsState("macron-8-liga")).resolves.toEqual(readyState);

    expect(mocks.context).toHaveBeenCalledOnce();
    expect(mocks.buildState).toHaveBeenCalledWith(context, "macron-8-liga", expect.any(Function));
    expect(mocks.cacheEntries[0].size).toBe(1);
    expect(mocks.cacheEntries[1].size).toBe(0);
  });

  it("does not cache a transient rejection and exposes only the generic error outside the cache read", async () => {
    const transientFailure = new Error("private database detail");
    mocks.context.mockRejectedValueOnce(transientFailure).mockResolvedValue(context);

    const firstState = await getPublicStandingsState();
    expect(firstState).toEqual({ status: "error" });
    expect(JSON.stringify(firstState)).not.toContain("private database detail");

    await expect(getPublicStandingsState()).resolves.toEqual(readyState);
    expect(mocks.context).toHaveBeenCalledTimes(2);
    expect(mocks.cacheEntries[0].size).toBe(1);
  });

  it("rejects malformed and repeated filters before any persistent cache read", async () => {
    await expect(getPublicStandingsState("Bad slug!")).resolves.toEqual({
      status: "invalid-filter",
      editions: [],
    });
    await expect(getPublicStandingsState(["macron-8-liga", "other"])).resolves.toEqual({
      status: "invalid-filter",
      editions: [],
    });

    expect(mocks.context).not.toHaveBeenCalled();
    expect(mocks.cacheEntries.every((entries) => entries.size === 0)).toBe(true);
  });

  it("does not create a standings cache entry for a well-formed unknown slug", async () => {
    await expect(getPublicStandingsState("unknown-competition")).resolves.toEqual({
      status: "invalid-filter",
      editions: [{ displayName: edition.displayName, slug: edition.slug }],
    });

    expect(mocks.context).toHaveBeenCalledOnce();
    expect(mocks.rows).not.toHaveBeenCalled();
    expect(mocks.buildState).not.toHaveBeenCalled();
    expect(mocks.cacheEntries[0].size).toBe(1);
    expect(mocks.cacheEntries[1].size).toBe(0);
  });

  it("returns one deterministic populated competition slug for the sitemap", async () => {
    const anotherEdition = {
      ...edition,
      id: "22222222-2222-4222-8222-222222222222",
      slug: "soutez-b",
    };
    mocks.context.mockResolvedValue({ editions: [edition, anotherEdition], teamSeasonIds: [] });
    mocks.rows.mockImplementation(async (editionId: string) =>
      editionId === anotherEdition.id ? [{ position: 1 }] : [],
    );

    await expect(getPublicStandingsSitemapSlugs()).resolves.toBe("soutez-b");
    expect(mocks.rows).toHaveBeenCalledWith(edition.id);
    expect(mocks.rows).toHaveBeenCalledWith(anotherEdition.id);
  });

  it("chooses only the first populated edition when multiple competitions have public rows", async () => {
    const anotherEdition = { ...edition, slug: "soutez-b" };
    mocks.context.mockResolvedValue({ editions: [edition, anotherEdition], teamSeasonIds: [] });
    mocks.rows.mockResolvedValue([{ position: 1 }]);

    await expect(getPublicStandingsSitemapSlugs()).resolves.toBe(edition.slug);
  });
});
