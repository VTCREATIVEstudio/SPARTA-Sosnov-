// @vitest-environment node

import { describe, expect, it, vi } from "vitest";

vi.mock("next/headers", () => ({
  cookies: async () => ({
    getAll: () => [],
    set: () => undefined,
  }),
}));

import {
  getPublicArticleBySlug,
  getPublicArticles,
  getPublicArticleSitemapPage,
} from "@/data-access/articles";
import { getPublicCompetitionEditions } from "@/data-access/competitions";
import { getPublicEvents } from "@/data-access/events";
import {
  getPublicGalleries,
  getPublicGalleryBySlug,
  getPublicGallerySitemapPage,
} from "@/data-access/galleries";
import { getPublicMatches } from "@/data-access/matches";
import { getPublicPartners } from "@/data-access/partners";
import { getPublicSiteSettings } from "@/data-access/site";
import { getPublicStandings } from "@/data-access/standings";
import { getPublicTeamBySlug, getPublicTeams } from "@/data-access/teams";
import { getPublicPlayerBySlug, getPublicPlayers } from "@/data-access/players";
import { createSupabasePublicClient } from "@/lib/supabase/public";
import { requireLocalSupabaseTestTarget } from "@/tests/helpers/supabase-test-target";

const hasLocalEnvironment = requireLocalSupabaseTestTarget(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
);
const publicPlayerSlug = process.env.T035_PUBLIC_PLAYER_SLUG ?? "michal-podrouzek";

describe.skipIf(!hasLocalEnvironment)("Supabase public data contracts", () => {
  it("načte pouze aktuální publikované hráče bez interních údajů", async () => {
    const players = await getPublicPlayers();
    const player = await getPublicPlayerBySlug(publicPlayerSlug);
    expect(players.length).toBeGreaterThan(0);
    expect(player.slug).toBe(publicPlayerSlug);
    expect(player.memberships.length).toBeGreaterThan(0);
    expect(player).not.toHaveProperty("id");
    expect(player).not.toHaveProperty("bio");
    expect(player.memberships[0]).not.toHaveProperty("id");
    await expect(getPublicPlayerBySlug("NEPLATNY-SLUG")).rejects.toMatchObject({
      code: "INVALID_INPUT",
    });
  });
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

  it("ověří skutečné PostgREST embedy detailů a sitemap i na prázdném obsahu", async () => {
    await expect(getPublicArticleBySlug("neexistujici-clanek")).rejects.toMatchObject({
      code: "NOT_FOUND",
    });
    await expect(getPublicGalleryBySlug("neexistujici-galerie")).rejects.toMatchObject({
      code: "NOT_FOUND",
    });
    const [articles, galleries] = await Promise.all([
      getPublicArticleSitemapPage(1),
      getPublicGallerySitemapPage(1),
    ]);
    expect(articles.items).toBeInstanceOf(Array);
    expect(galleries.items).toBeInstanceOf(Array);
  });

  it("odmítne přímé PostgREST čtení interních sloupců", async () => {
    const client = createSupabasePublicClient();
    const probes = [
      client.from("media_assets").select("original_filename").limit(1),
      client.from("articles").select("author_profile_id").limit(1),
      client.from("site_settings").select("updated_by").limit(1),
    ];
    for (const result of await Promise.all(probes)) {
      expect(result.error?.code).toBe("42501");
    }
  });
});
