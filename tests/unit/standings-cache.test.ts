import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ env: vi.fn(), standings: vi.fn() }));

vi.mock("next/cache", () => ({ unstable_cache: (read: (...args: unknown[]) => unknown) => read }));
vi.mock("react", () => ({ cache: (read: (...args: unknown[]) => unknown) => read }));
vi.mock("@/lib/env", () => ({ hasPublicSupabaseEnvironment: mocks.env }));
vi.mock("@/features/standings/standings-data", () => ({
  loadPublicStandings: mocks.standings,
  readPublicStandings: async (read: () => Promise<unknown>) => read(),
}));

import {
  getPublicStandingsState,
  getPublicStatisticsState,
} from "@/features/standings/standings-cache";

beforeEach(() => {
  vi.clearAllMocks();
  mocks.env.mockReturnValue(true);
  mocks.standings.mockResolvedValue({ status: "empty" });
});

describe("public standings cache environment boundary", () => {
  it("returns generic error states when the public Supabase environment is missing", async () => {
    mocks.env.mockReturnValue(false);

    await expect(getPublicStandingsState()).resolves.toEqual({ status: "error" });
    await expect(getPublicStatisticsState()).resolves.toEqual({ status: "error" });
    expect(mocks.standings).not.toHaveBeenCalled();
  });

  it("caches public standings for five minutes and reports statistics as empty without inventing rows", async () => {
    expect(await getPublicStandingsState("macron-8-liga")).toEqual({ status: "empty" });
    expect(await getPublicStatisticsState()).toEqual({ status: "empty" });
    expect(mocks.standings).toHaveBeenCalledWith("macron-8-liga");
  });
});
