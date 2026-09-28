import { describe, expect, it } from "vitest";

import {
  createStandingsMetadata,
  createStatisticsMetadata,
} from "@/features/standings/standings-seo";

const siteUrl = new URL("https://sparta.example/");

describe("public standings and statistics SEO", () => {
  it("indexes only a populated standings page with one absolute canonical", () => {
    const metadata = createStandingsMetadata(
      {
        status: "ready",
        data: {
          competitionName: "MACRON 8. liga",
          competitionSlug: "macron-8-liga",
          editions: [],
          seasonName: "2026/27",
          standings: [],
        },
      },
      siteUrl,
    );

    expect(metadata).toMatchObject({
      alternates: { canonical: "https://sparta.example/tabulka" },
      openGraph: { url: "https://sparta.example/tabulka" },
      robots: { index: true },
    });
    expect(createStandingsMetadata({ status: "empty" }, siteUrl).robots).toMatchObject({
      index: false,
    });
  });

  it("keeps statistics unindexed until an authoritative source exists", () => {
    const metadata = createStatisticsMetadata({ status: "empty" }, siteUrl);

    expect(metadata).toMatchObject({
      alternates: { canonical: "https://sparta.example/statistiky" },
      openGraph: { url: "https://sparta.example/statistiky" },
      robots: { index: false },
    });
  });
});
