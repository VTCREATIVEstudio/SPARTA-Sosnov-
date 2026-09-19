import { describe, expect, it } from "vitest";

import { createTeamMetadata, createTeamsMetadata } from "@/features/teams/teams-seo";
import { teamDetailData, teamListItem } from "@/tests/fixtures/teams";

const siteUrl = new URL("https://sparta.example/");

describe("teams SEO", () => {
  it("creates indexable list and route-specific detail canonicals", () => {
    expect(createTeamsMetadata({ status: "ready", data: [teamListItem] }, siteUrl)).toMatchObject({
      alternates: { canonical: "https://sparta.example/tymy" },
      robots: { index: true },
    });
    expect(createTeamMetadata({ status: "ready", data: teamDetailData }, siteUrl)).toMatchObject({
      title: { absolute: "SPARTA Sosnová A | SPARTA Sosnová" },
      alternates: { canonical: "https://sparta.example/tymy/a-tym" },
      robots: { index: true },
    });
  });

  it("does not index empty, failed or absent resources", () => {
    expect(createTeamsMetadata({ status: "ready", data: [] }, siteUrl)).toMatchObject({
      robots: { index: false },
    });
    expect(createTeamsMetadata({ status: "error" }, siteUrl)).toMatchObject({
      robots: { index: false },
    });
    expect(createTeamMetadata({ status: "not-found" }, siteUrl)).toMatchObject({
      robots: { index: false },
    });
  });
});
