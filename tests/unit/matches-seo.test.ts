import { describe, expect, it } from "vitest";

import { createMatchesMetadata } from "@/features/matches/matches-seo";
import type { PublicMatchOverview } from "@/features/matches/matches-data";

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
});
