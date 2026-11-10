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
      alternates: { canonical: "https://sparta.example/tabulka?soutez=macron-8-liga" },
      openGraph: { url: "https://sparta.example/tabulka?soutez=macron-8-liga" },
      robots: { index: false },
    });
    expect(
      createStandingsMetadata({ status: "empty", editions: [] }, siteUrl).robots,
    ).toMatchObject({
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

  it("keeps invalid competition filters canonical to the listing and unindexed", () => {
    const metadata = createStandingsMetadata({ status: "invalid-filter", editions: [] }, siteUrl);

    expect(metadata).toMatchObject({
      alternates: { canonical: "https://sparta.example/tabulka" },
      openGraph: { url: "https://sparta.example/tabulka" },
      robots: { index: false, follow: true },
    });
  });
});
