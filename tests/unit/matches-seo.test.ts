import { describe, expect, it } from "vitest";

import {
  createMatchArchiveMetadata,
  createMatchDetailMetadata,
  createMatchesMetadata,
} from "@/features/matches/matches-seo";
import type {
  PublicMatchArchiveState,
  PublicMatchDetailState,
  PublicMatchOverview,
} from "@/features/matches/matches-data";

const siteUrl = new URL("https://sparta.example/");

describe("matches metadata", () => {
  it("keeps an empty matches listing out of the index", () => {
    const state: PublicMatchOverview = {
      recentResults: { status: "ready", data: [] },
      upcomingMatches: { status: "ready", data: [] },
    };

    expect(createMatchesMetadata(state, siteUrl)).toMatchObject({
      title: { absolute: "Zápasy | SPARTA Sosnová" },
      description: expect.stringContaining("ověřené výsledky"),
      alternates: { canonical: "https://sparta.example/zapasy" },
      robots: { index: false, follow: true },
    });
  });

  it("indexes the matches listing only when an actual public match is present", () => {
    const state: PublicMatchOverview = {
      recentResults: { status: "ready", data: [] },
      upcomingMatches: {
        status: "ready",
        data: [
          {
            away: { isClub: false, name: "Soupeř FC" },
            competition: "Okresní přebor",
            halftimeScore: null,
            home: { isClub: true, name: "SPARTA Sosnová A" },
            kickoffAt: "2026-09-28T15:00:00Z",
            publicNote: null,
            score: null,
            season: null,
            slug: "sparta-sosnova-souper",
            status: "scheduled",
            team: { isPubliclyLinkable: true, name: "SPARTA Sosnová A", slug: "a-tym" },
            venue: null,
          },
        ],
      },
    };
    expect(createMatchesMetadata(state, siteUrl).robots).toMatchObject({
      index: true,
      follow: true,
    });
  });

  it("does not index when public match data cannot be read", () => {
    const state: PublicMatchOverview = {
      recentResults: { status: "error" },
      upcomingMatches: { status: "error" },
    };

    expect(createMatchesMetadata(state, siteUrl)).toMatchObject({
      robots: { index: false, follow: true },
    });
  });

  it("uses only actual match data for the detail canonical and indexable metadata", () => {
    const state: PublicMatchDetailState = {
      status: "ready",
      data: {
        away: { isClub: true, name: "SPARTA Sosnová A" },
        competition: "Okresní přebor",
        home: { isClub: false, name: "Soupeř FC" },
        halftimeScore: null,
        kickoffAt: "2026-09-28T15:00:00Z",
        publicNote: null,
        score: null,
        season: null,
        slug: "sparta-sosnova-souper",
        status: "scheduled",
        team: { isPubliclyLinkable: true, name: "SPARTA Sosnová A", slug: "a-tym" },
        venue: null,
      },
    };

    expect(createMatchDetailMetadata(state, siteUrl)).toMatchObject({
      title: { absolute: "Soupeř FC – SPARTA Sosnová A | SPARTA Sosnová" },
      description: expect.stringContaining("Okresní přebor"),
      alternates: { canonical: "https://sparta.example/zapasy/sparta-sosnova-souper" },
      robots: { index: true, follow: true },
      openGraph: { url: "https://sparta.example/zapasy/sparta-sosnova-souper" },
    });
  });

  it("sets noindex and avoids canonical metadata for missing or failed detail data", () => {
    for (const state of [{ status: "not-found" }, { status: "error" }] as const) {
      const metadata = createMatchDetailMetadata(state, siteUrl);
      expect(metadata.robots).toMatchObject({ index: false, follow: true });
      expect(metadata).not.toHaveProperty("alternates");
      expect(metadata).not.toHaveProperty("description");
      expect(metadata).not.toHaveProperty("openGraph");
    }
  });

  it("indexes only archive page one and normalizes paginated canonicals", () => {
    const archivePage = (page: number): PublicMatchArchiveState => ({
      data: {
        items: [],
        page,
        pageSize: 20,
        total: 21,
        totalPages: 2,
      },
      status: "ready",
    });

    expect(createMatchArchiveMetadata(archivePage(1), siteUrl)).toMatchObject({
      title: { absolute: "Archiv zápasů | SPARTA Sosnová" },
      description: expect.stringContaining("historických zápasů"),
      alternates: { canonical: "https://sparta.example/zapasy/archiv" },
      robots: { index: true, follow: true },
    });
    expect(createMatchArchiveMetadata(archivePage(2), siteUrl)).toMatchObject({
      alternates: { canonical: "https://sparta.example/zapasy/archiv?page=2" },
      robots: { index: false, follow: true },
    });
  });

  it("keeps empty archive canonical but noindexes empty, invalid and failed archive states", () => {
    const empty = createMatchArchiveMetadata({ status: "empty" }, siteUrl);
    expect(empty).toMatchObject({
      alternates: { canonical: "https://sparta.example/zapasy/archiv" },
      robots: { index: false, follow: true },
    });

    for (const state of [
      { status: "invalid-page" },
      { status: "error" },
      { page: 5, status: "out-of-range", totalPages: 2 },
    ] as const) {
      const metadata = createMatchArchiveMetadata(state, siteUrl);
      expect(metadata.robots).toMatchObject({ index: false, follow: true });
      expect(metadata).not.toHaveProperty("alternates");
    }
  });
});
