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
});
