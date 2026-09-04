// @vitest-environment node

import { describe, expect, it, vi } from "vitest";

vi.mock("next/headers", () => ({
  cookies: async () => ({
    getAll: () => [],
    set: () => undefined,
  }),
}));

import { getPublicArticles } from "@/data-access/articles";
import { getPublicCompetitionEditions } from "@/data-access/competitions";
import { getPublicEvents } from "@/data-access/events";
import { getPublicGalleries } from "@/data-access/galleries";
import { getPublicMatches } from "@/data-access/matches";
import { getPublicPartners } from "@/data-access/partners";
import { getPublicSiteSettings } from "@/data-access/site";
import { getPublicStandings } from "@/data-access/standings";
import { getPublicTeamBySlug, getPublicTeams } from "@/data-access/teams";

const hasRemoteEnvironment = Boolean(
  process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
);

describe.skipIf(!hasRemoteEnvironment)("Supabase public data contracts", () => {
  it("načte veřejný klub, týmovou sezonu a omezenou soupisku", async () => {
    const teams = await getPublicTeams({ pageSize: 10 });
    const team = await getPublicTeamBySlug("a-tym");

    expect(teams.total).toBeGreaterThan(0);
    expect(team.slug).toBe("a-tym");
    expect(team.players.length).toBeLessThanOrEqual(100);
    expect(team.staff.length).toBeLessThanOrEqual(50);
    expect(team.players.filter((player) => player.isCaptain)).toHaveLength(1);
    expect(team.players[0]).not.toHaveProperty("first_name");
  });

  it("ověří veřejné sportovní listy a jejich stránkování", async () => {
    const competitions = await getPublicCompetitionEditions({ pageSize: 10 });
    const matches = await getPublicMatches({ pageSize: 10 });

    expect(competitions.total).toBeGreaterThan(0);
    expect(matches.items.length).toBeLessThanOrEqual(10);

    const standings = await getPublicStandings({
      competitionEditionId: competitions.items[0].id,
      pageSize: 100,
    });

    expect(standings.items.length).toBeLessThanOrEqual(100);
  });

  it("ověří veřejné obsahové listy bez požadavku na existující obsah", async () => {
    const [articles, galleries, events, partners, settings] = await Promise.all([
      getPublicArticles({ pageSize: 10 }),
      getPublicGalleries({ pageSize: 10 }),
      getPublicEvents({ pageSize: 10 }),
      getPublicPartners({ pageSize: 10 }),
      getPublicSiteSettings(),
    ]);

    expect(articles.items.length).toBeLessThanOrEqual(10);
    expect(galleries.items.length).toBeLessThanOrEqual(10);
    expect(events.items.length).toBeLessThanOrEqual(10);
    expect(partners.total).toBeGreaterThan(0);
    expect(settings.officialName).toBe("SPARTA Sosnová");
  });
});
