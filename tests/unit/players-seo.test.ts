import { describe, expect, it } from "vitest";

import { createPlayerMetadata, createPlayersMetadata } from "@/features/players/players-seo";
import { publicPlayer } from "@/tests/fixtures/players";

const siteUrl = new URL("https://sparta.example/");

describe("players SEO", () => {
  it("indexes only a populated list and valid detail with canonical URLs", () => {
    expect(createPlayersMetadata({ status: "ready", data: [publicPlayer] }, siteUrl)).toMatchObject(
      {
        alternates: { canonical: "https://sparta.example/hraci" },
        robots: { index: true },
      },
    );
    expect(createPlayerMetadata({ status: "ready", data: publicPlayer }, siteUrl)).toMatchObject({
      alternates: { canonical: "https://sparta.example/hraci/michal-podrouzek" },
      robots: { index: true },
    });
  });

  it("does not index empty, failed or absent resources", () => {
    expect(createPlayersMetadata({ status: "ready", data: [] }, siteUrl).robots).toMatchObject({
      index: false,
    });
    expect(createPlayersMetadata({ status: "error" }, siteUrl).robots).toMatchObject({
      index: false,
    });
    expect(createPlayerMetadata({ status: "not-found" }, siteUrl).robots).toMatchObject({
      index: false,
    });
    expect(createPlayerMetadata({ status: "error" }, siteUrl).robots).toMatchObject({
      index: false,
    });
  });

  it("uses a page-specific canonical and only indexes available roster pages", () => {
    const players = Array.from({ length: 13 }, (_, index) => ({
      ...publicPlayer,
      slug: `player-${index + 1}`,
    }));

    expect(createPlayersMetadata({ status: "ready", data: players }, siteUrl, 2)).toMatchObject({
      alternates: { canonical: "https://sparta.example/hraci?page=2" },
      robots: { index: true },
    });
    expect(
      createPlayersMetadata({ status: "ready", data: players }, siteUrl, 3).robots,
    ).toMatchObject({
      index: false,
    });
  });
});
