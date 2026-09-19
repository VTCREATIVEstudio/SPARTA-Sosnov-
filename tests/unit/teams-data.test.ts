import { beforeEach, describe, expect, it, vi } from "vitest";

import { ApplicationError } from "@/lib/application/errors";
import { teamDetail, teamDetailData, teamListItem } from "@/tests/fixtures/teams";

const mocks = vi.hoisted(() => ({
  competitions: vi.fn(),
  detail: vi.fn(),
  env: vi.fn(),
  list: vi.fn(),
}));

vi.mock("next/cache", () => ({ unstable_cache: (read: unknown) => read }));
vi.mock("react", () => ({ cache: (read: unknown) => read }));
vi.mock("@/data-access/teams", () => ({
  getPublicTeamBySlug: mocks.detail,
  getPublicTeams: mocks.list,
}));
vi.mock("@/data-access/competitions", () => ({
  getPublicCompetitionEditions: mocks.competitions,
}));
vi.mock("@/lib/env", () => ({ hasPublicSupabaseEnvironment: mocks.env }));

import { getPublicTeamState, getPublicTeamsState } from "@/features/teams/teams-cache";

beforeEach(() => {
  vi.clearAllMocks();
  mocks.env.mockReturnValue(true);
  mocks.list.mockResolvedValue({ items: [teamListItem] });
  mocks.detail.mockResolvedValue(teamDetail);
  mocks.competitions.mockResolvedValue({ items: teamDetailData.competitions });
});

describe("teams data boundary", () => {
  it("guards all readers when the public environment is missing", async () => {
    mocks.env.mockReturnValue(false);
    expect(await getPublicTeamsState()).toEqual({ status: "error" });
    expect(await getPublicTeamState("a-tym")).toEqual({ status: "error" });
    expect(mocks.list).not.toHaveBeenCalled();
    expect(mocks.detail).not.toHaveBeenCalled();
  });

  it("loads competitions using the resolved current team season", async () => {
    expect(await getPublicTeamState("a-tym")).toEqual({
      status: "ready",
      data: teamDetailData,
    });
    expect(mocks.detail).toHaveBeenCalledWith("a-tym");
    expect(mocks.competitions).toHaveBeenCalledWith({
      pageSize: 20,
      teamSeasonId: teamListItem.teamSeason.id,
    });
  });

  it("maps absent and invalid public slugs to not-found but hides data failures", async () => {
    for (const code of ["NOT_FOUND", "INVALID_INPUT"] as const) {
      mocks.detail.mockRejectedValueOnce(new ApplicationError(code, "internal detail"));
      expect(await getPublicTeamState("missing")).toEqual({ status: "not-found" });
    }
    mocks.detail.mockRejectedValueOnce(new Error("database detail"));
    expect(await getPublicTeamState("a-tym")).toEqual({ status: "error" });
  });
});
