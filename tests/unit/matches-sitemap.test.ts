import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ matches: vi.fn() }));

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
vi.mock("@/lib/env", () => ({ getSiteUrl: () => new URL("https://sparta.example/") }));

import sitemap from "@/app/sitemap";

beforeEach(() => {
  mocks.matches.mockResolvedValue({
    latestResult: { status: "ready", data: null },
    upcomingMatches: { status: "ready", data: [] },
  });
});

describe("matches sitemap entry", () => {
  it("includes only the matches landing page when a real match exists", async () => {
    mocks.matches.mockResolvedValue({
      latestResult: { status: "ready", data: null },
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
