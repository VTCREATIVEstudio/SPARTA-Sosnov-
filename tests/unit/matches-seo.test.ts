import { describe, expect, it } from "vitest";

import { createMatchDetailMetadata, createMatchesMetadata } from "@/features/matches/matches-seo";
import type { PublicMatchDetailState, PublicMatchOverview } from "@/features/matches/matches-data";

const siteUrl = new URL("https://sparta.example/");

describe("matches metadata", () => {
  it("provides route-specific title, description, canonical and public indexation", () => {
    const state: PublicMatchOverview = {
      latestResult: { status: "ready", data: null },
      nextMatch: { status: "ready", data: null },
    };

    expect(createMatchesMetadata(state, siteUrl)).toMatchObject({
      title: { absolute: "Zápasy | SPARTA Sosnová" },
      description: expect.stringContaining("ověřené výsledky"),
      alternates: { canonical: "https://sparta.example/zapasy" },
      robots: { index: true, follow: true },
    });
  });

  it("does not index when public match data cannot be read", () => {
    const state: PublicMatchOverview = {
      latestResult: { status: "error" },
      nextMatch: { status: "error" },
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
        kickoffAt: "2026-09-28T15:00:00Z",
        score: null,
        season: null,
        slug: "sparta-sosnova-souper",
        status: "scheduled",
        team: { name: "SPARTA Sosnová A", slug: "a-tym" },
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
});
