import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ matches: vi.fn() }));
const standingsMock = vi.hoisted(() => ({ getSitemapSlug: vi.fn() }));
const articlesMock = vi.hoisted(() => ({ getEntries: vi.fn() }));
const galleriesMock = vi.hoisted(() => ({ getEntries: vi.fn() }));
const partnersMock = vi.hoisted(() => ({ getState: vi.fn() }));
const previewMock = vi.hoisted(() => vi.fn(() => false));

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
  getPublicStandingsSitemapSlug: standingsMock.getSitemapSlug,
}));
vi.mock("@/features/articles/articles-cache", () => ({
  getPublicNewsSitemapEntries: articlesMock.getEntries,
}));
vi.mock("@/features/galleries/galleries-cache", () => ({
  getPublicGallerySitemapEntries: galleriesMock.getEntries,
}));
vi.mock("@/features/partners/partners-cache", () => ({
  getPublicPartnersState: partnersMock.getState,
}));
vi.mock("@/lib/env", () => ({
  getSiteUrl: () => new URL("https://sparta.example/"),
  isPreviewDeployment: previewMock,
}));

import sitemap from "@/app/sitemap";

beforeEach(() => {
  vi.clearAllMocks();
  previewMock.mockReturnValue(false);
  mocks.matches.mockResolvedValue({
    recentResults: { status: "ready", data: [] },
    upcomingMatches: { status: "ready", data: [] },
  });
  standingsMock.getSitemapSlug.mockResolvedValue(null);
  articlesMock.getEntries.mockResolvedValue([]);
  galleriesMock.getEntries.mockResolvedValue([]);
  partnersMock.getState.mockResolvedValue({ status: "empty" });
});

it("does not read public data or publish sitemap entries in Preview", async () => {
  previewMock.mockReturnValue(true);

  expect(await sitemap()).toEqual([]);
  expect(mocks.matches).not.toHaveBeenCalled();
  expect(standingsMock.getSitemapSlug).not.toHaveBeenCalled();
  expect(articlesMock.getEntries).not.toHaveBeenCalled();
  expect(galleriesMock.getEntries).not.toHaveBeenCalled();
  expect(partnersMock.getState).not.toHaveBeenCalled();
});

describe("partners sitemap entry", () => {
  it("includes the route only with active approved partners", async () => {
    partnersMock.getState.mockResolvedValue({ status: "ready", groups: [{}] });
    expect((await sitemap()).map((entry) => entry.url)).toContain(
      "https://sparta.example/partneri",
    );
    partnersMock.getState.mockResolvedValue({ status: "empty" });
    expect((await sitemap()).map((entry) => entry.url)).not.toContain(
      "https://sparta.example/partneri",
    );
  });
});

it("excludes deferred sections even when their data readers would return entries", async () => {
  articlesMock.getEntries.mockResolvedValue([{ slug: "overena-zprava" }]);
  galleriesMock.getEntries.mockResolvedValue([{ slug: "fotbalove-finale" }]);
  standingsMock.getSitemapSlug.mockResolvedValue("soutez-b");

  const paths = (await sitemap()).map((entry) => new URL(entry.url).pathname);
  for (const section of ["/novinky", "/galerie", "/tabulka", "/statistiky", "/foundation"]) {
    expect(paths.some((path) => path === section || path.startsWith(section + "/"))).toBe(false);
  }
  expect(articlesMock.getEntries).not.toHaveBeenCalled();
  expect(galleriesMock.getEntries).not.toHaveBeenCalled();
  expect(standingsMock.getSitemapSlug).not.toHaveBeenCalled();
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
