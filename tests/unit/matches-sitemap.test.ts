import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ matches: vi.fn() }));
const standingsMock = vi.hoisted(() => ({ getSitemapSlugs: vi.fn() }));

vi.mock("@/features/matches/matches-cache", () => ({
  getCachedPublicMatchOverview: mocks.matches,
}));
vi.mock("@/features/club/club-cache", () => ({
  getClubAbout: vi.fn().mockResolvedValue({ status: "error" }),
  getClubSettings: vi.fn().mockResolvedValue({ status: "error" }),
}));
vi.mock("@/features/teams/teams-cache", () => ({
  getPublicTeamsState: vi.fn().mockResolvedValue({ status: "error" }),
}));
vi.mock("@/features/players/players-cache", () => ({
  getPublicPlayersState: vi.fn().mockResolvedValue({ status: "error" }),
}));
vi.mock("@/features/standings/standings-cache", () => ({
  getPublicStandingsSitemapSlugs: standingsMock.getSitemapSlugs,
}));
vi.mock("@/lib/env", () => ({ getSiteUrl: () => new URL("https://sparta.example/") }));

import sitemap from "@/app/sitemap";

beforeEach(() => {
  mocks.matches.mockResolvedValue({
    recentResults: { status: "ready", data: [] },
    upcomingMatches: { status: "ready", data: [] },
  });
  standingsMock.getSitemapSlugs.mockResolvedValue([]);
});

describe("standings sitemap entry", () => {
  it("includes only populated competition URLs even when the default edition is empty", async () => {
    standingsMock.getSitemapSlugs.mockResolvedValue(["soutez-b"]);
    expect((await sitemap()).map((entry) => entry.url)).toContain(
      "https://sparta.example/tabulka?soutez=soutez-b",
    );

    standingsMock.getSitemapSlugs.mockResolvedValue([]);
    expect((await sitemap()).map((entry) => entry.url)).not.toContain(
      "https://sparta.example/tabulka",
    );
    expect((await sitemap()).map((entry) => entry.url)).not.toContain(
      "https://sparta.example/statistiky",
    );
  });
});

describe("matches sitemap entry", () => {
  it("includes only the matches landing page when a real match exists", async () => {
    mocks.matches.mockResolvedValue({
      recentResults: { status: "ready", data: [] },
      upcomingMatches: {
        status: "ready",
        data: [{ slug: "sparta-sosnova-souper" }],
      },
    });

    const urls = (await sitemap()).map((entry) => entry.url);

    expect(urls).toContain("https://sparta.example/zapasy");
    expect(urls).not.toContain("https://sparta.example/zapasy/sparta-sosnova-souper");
    expect(urls).not.toContain("https://sparta.example/zapasy/archiv");
    expect(urls).not.toContain("https://sparta.example/zapasy/archiv?page=2");
  });

  it("omits matches when no public match data exists", async () => {
    const urls = (await sitemap()).map((entry) => entry.url);

    expect(urls).not.toContain("https://sparta.example/zapasy");
  });
});
