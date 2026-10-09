import { beforeEach, describe, expect, it, vi } from "vitest";

const clientMocks = vi.hoisted(() => ({
  createAdminClient: vi.fn(),
  createPublicClient: vi.fn(),
  createServerClient: vi.fn(),
}));

vi.mock("@/lib/supabase/admin", () => ({
  createSupabaseAdminClient: clientMocks.createAdminClient,
}));
vi.mock("@/lib/supabase/server", () => ({
  createSupabaseServerClient: clientMocks.createServerClient,
}));
vi.mock("@/lib/supabase/public", () => ({
  createSupabasePublicClient: clientMocks.createPublicClient,
}));

import {
  getPublicGalleries,
  getPublicGalleryBySlug,
  getPublicGallerySitemapPage,
} from "@/data-access/galleries";
import {
  getPublicArticleBySlug,
  getPublicArticleSitemapPage,
  getPublicArticles,
} from "@/data-access/articles";
import { writeAuditEntry } from "@/data-access/audit";
import { getPublicCompetitionEditions } from "@/data-access/competitions";
import { getPublicMatchBySlug, getPublicMatches } from "@/data-access/matches";
import { getPublicClubPageByKey, getPublicClubPageBySlug } from "@/data-access/site";
import { getPublicTeamBySlug, getPublicTeams } from "@/data-access/teams";
import { getPublicStandings } from "@/data-access/standings";
import { ApplicationError, toSafeErrorDto } from "@/lib/application/errors";

type QueryResponse = Readonly<{
  count?: number | null;
  data: unknown;
  error: unknown;
}>;

function createQueryBuilder(response: QueryResponse) {
  const builder = {
    delete: vi.fn(),
    eq: vi.fn(),
    from: vi.fn(),
    gte: vi.fn(),
    in: vi.fn(),
    insert: vi.fn(),
    limit: vi.fn(),
    lte: vi.fn(),
    maybeSingle: vi.fn(),
    order: vi.fn(),
    not: vi.fn(),
    or: vi.fn(),
    range: vi.fn(),
    rpc: vi.fn(),
    select: vi.fn(),
    single: vi.fn(),
    update: vi.fn(),
    result: response,
  };

  for (const method of [
    builder.delete,
    builder.eq,
    builder.from,
    builder.gte,
    builder.in,
    builder.insert,
    builder.lte,
    builder.order,
    builder.not,
    builder.or,
    builder.rpc,
    builder.select,
    builder.update,
  ]) {
    method.mockReturnValue(builder);
  }

  builder.limit.mockImplementation((_limit, options) =>
    options?.referencedTable ? builder : Promise.resolve(response),
  );
  builder.maybeSingle.mockResolvedValue(response);
  builder.range.mockResolvedValue(response);
  builder.single.mockResolvedValue(response);

  return builder;
}

describe("data-access integration contracts", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("news reads use the anonymous client and published, time-bounded queries", async () => {
    const list = createQueryBuilder({ count: 0, data: [], error: null });
    clientMocks.createPublicClient.mockReturnValue(list);
    await expect(getPublicArticles({ page: 2, pageSize: 12 })).resolves.toMatchObject({
      total: 0,
      page: 2,
    });
    expect(list.from).toHaveBeenCalledWith("articles");
    expect(list.eq).toHaveBeenCalledWith("publication_status", "published");
    expect(list.lte).toHaveBeenCalledWith("published_at", expect.any(String));
    expect(list.range).toHaveBeenCalledWith(12, 23);
    expect(clientMocks.createAdminClient).not.toHaveBeenCalled();
    expect(clientMocks.createServerClient).not.toHaveBeenCalled();

    const published = createQueryBuilder({
      count: 1,
      data: [
        {
          title: "Ověřená zpráva",
          slug: "overena-zprava",
          excerpt: "Schválený článek o dění v klubu.",
          published_at: "2026-10-08T12:00:00+00:00",
          body: { version: 1, blocks: [{ type: "paragraph", text: "Obsah zprávy." }] },
          category: { name: "Klub", slug: "klub" },
          cover_media: {
            object_path: "articles/cover.webp",
            mime_type: "image/webp",
            width: 1200,
            height: 675,
            alt_text: "Fotografie týmu",
          },
        },
      ],
      error: null,
    });
    clientMocks.createPublicClient.mockReturnValue(published);
    const publicPage = await getPublicArticles({ page: 1, pageSize: 12 });
    expect(publicPage.items[0]).not.toHaveProperty("id");
    expect(publicPage.items[0].category).not.toHaveProperty("id");
    expect(publicPage.items[0].cover).not.toHaveProperty("id");
    expect(published.select.mock.calls[0][0]).toContain("body");
    expect(published.select.mock.calls[0][0]).not.toMatch(/(^|,|\s)id(,|\s|$)/u);

    const invalidPublished = createQueryBuilder({
      count: 13,
      data: [
        {
          title: "Neplatný obsah",
          slug: "neplatny-obsah",
          excerpt: "Schválený perex, ale obsah není publikovatelný.",
          published_at: "2026-10-08T12:00:00+00:00",
          body: { html: "<script>bad</script>" },
          category: { name: "Klub", slug: "klub" },
          cover_media: null,
        },
      ],
      error: null,
    });
    clientMocks.createPublicClient.mockReturnValue(invalidPublished);
    await expect(getPublicArticles({ page: 2, pageSize: 12 })).rejects.toMatchObject({
      code: "INVALID_DATA",
    });
    expect(invalidPublished.range).toHaveBeenCalledWith(12, 23);

    const detail = createQueryBuilder({ data: null, error: null });
    clientMocks.createPublicClient.mockReturnValue(detail);
    await expect(getPublicArticleBySlug("nezverejneny-clanek")).rejects.toMatchObject({
      code: "NOT_FOUND",
    });
    expect(detail.eq).toHaveBeenCalledWith("publication_status", "published");
    expect(detail.lte).toHaveBeenCalledWith("published_at", expect.any(String));
    expect(detail.eq).toHaveBeenCalledWith("slug", "nezverejneny-clanek");

    const sitemap = createQueryBuilder({ count: 0, data: [], error: null });
    clientMocks.createPublicClient.mockReturnValue(sitemap);
    await expect(getPublicArticleSitemapPage(1)).resolves.toMatchObject({ total: 0 });
    expect(sitemap.select).toHaveBeenCalledWith(
      "slug, published_at, body, category:article_categories!inner (slug)",
      { count: "exact" },
    );
    expect(sitemap.eq).toHaveBeenCalledWith("publication_status", "published");
    expect(sitemap.lte).toHaveBeenCalledWith("published_at", expect.any(String));
  });

  it("gallery reads use published public data and expose only safe gallery/media fields", async () => {
    const list = createQueryBuilder({
      count: 1,
      data: [
        {
          title: "Finále poháru",
          slug: "finale-poharu",
          description: "Fotografie z finále.",
          published_at: "2026-10-08T12:00:00+00:00",
          gallery_media: [
            {
              display_order: 0,
              alt_text: "Předání poháru",
              media: {
                id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
                alt_text: "Fotografie z utkání",
                height: 800,
                mime_type: "image/webp",
                object_path: "galleries/finale/public.webp",
                width: 1200,
                bucket_id: "club-public",
                status: "active",
              },
            },
          ],
        },
      ],
      error: null,
    });
    clientMocks.createPublicClient.mockReturnValue(list);
    const result = await getPublicGalleries({ page: 2, pageSize: 12 });
    expect(result).toMatchObject({ page: 2, total: 1, items: [{ slug: "finale-poharu" }] });
    expect(result.items[0].cover.altText).toBe("Předání poháru");
    expect(result.items[0]).not.toHaveProperty("id");
    expect(result.items[0].cover).not.toHaveProperty("id");
    expect(list.from).toHaveBeenCalledWith("galleries");
    expect(list.eq).toHaveBeenCalledWith("publication_status", "published");
    expect(list.lte).toHaveBeenCalledWith("published_at", expect.any(String));
    expect(list.range).toHaveBeenCalledWith(12, 23);
    expect(list.limit).toHaveBeenCalledWith(1, { referencedTable: "gallery_media" });
    expect(list.select.mock.calls[0][0]).toContain("gallery_media!inner");
    expect(list.select.mock.calls[0][0]).toContain("media_assets!inner");
    expect(clientMocks.createAdminClient).not.toHaveBeenCalled();
    expect(clientMocks.createServerClient).not.toHaveBeenCalled();

    const detail = createQueryBuilder({
      data: {
        title: "Prázdné album",
        slug: "prazdne-album",
        description: null,
        published_at: "2026-10-08T12:00:00+00:00",
        gallery_media: [
          {
            display_order: 0,
            alt_text: null,
            media: null,
          },
        ],
      },
      error: null,
    });
    clientMocks.createPublicClient.mockReturnValue(detail);
    const empty = await getPublicGalleryBySlug("prazdne-album");
    expect(empty.photos).toEqual([]);
    expect(empty.cover).toBeNull();
    expect(JSON.stringify(empty)).not.toContain("club-originals");
    expect(JSON.stringify(empty)).not.toContain("galleries/private");
    expect(detail.eq).toHaveBeenCalledWith("publication_status", "published");
    expect(detail.lte).toHaveBeenCalledWith("published_at", expect.any(String));

    const sitemap = createQueryBuilder({ count: 0, data: [], error: null });
    clientMocks.createPublicClient.mockReturnValue(sitemap);
    await getPublicGallerySitemapPage(1);
    expect(sitemap.select.mock.calls[0][0]).toContain("gallery_media!inner");
  });

  it("club reads constrain publication, time and the selected key or slug", async () => {
    const query = createQueryBuilder({ data: null, error: null });
    clientMocks.createPublicClient.mockReturnValue(query);
    await expect(getPublicClubPageByKey("about")).rejects.toMatchObject({ code: "NOT_FOUND" });
    expect(query.eq).toHaveBeenCalledWith("page_key", "about");
    expect(query.eq).toHaveBeenCalledWith("publication_status", "published");
    expect(query.lte).toHaveBeenCalledWith("published_at", expect.any(String));
    expect(query.select).toHaveBeenCalledWith(
      "id, page_key, title, slug, body, published_at, meta_title, meta_description",
    );
    await expect(getPublicClubPageBySlug("o-klubu")).rejects.toMatchObject({ code: "NOT_FOUND" });
    expect(query.eq).toHaveBeenCalledWith("slug", "o-klubu");
    clientMocks.createPublicClient.mockClear();
    await expect(getPublicClubPageByKey("private")).rejects.toMatchObject({
      code: "INVALID_INPUT",
    });
    expect(clientMocks.createPublicClient).not.toHaveBeenCalled();
    expect(clientMocks.createAdminClient).not.toHaveBeenCalled();
  });

  it("načte omezenou stránku zápasů a vrátí pouze veřejný DTO", async () => {
    const query = createQueryBuilder({
      data: {
        items: [
          {
            away_score: 1,
            halftime_away_score: 0,
            club_side: "home",
            competition_name_snapshot: "Testovací soutěž 2026/27",
            competition_edition_id: "55555555-5555-4555-8555-555555555555",
            home_score: 2,
            halftime_home_score: 1,
            id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
            kickoff_at: "2026-09-01T15:00:00Z",
            opponent_id: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb",
            opponent_name_snapshot: "Testovací soupeř",
            public_note: null,
            season_name_snapshot: "2026/27",
            season_slug: "2026-27",
            slug: "testovaci-zapas",
            status: "played",
            team_id: "22222222-2222-4222-8222-222222222222",
            team_is_publicly_linkable: true,
            team_name_snapshot: "SPARTA Sosnová A",
            team_season_id: "33333333-3333-4333-8333-333333333333",
            team_slug: "a-tym",
            venue_city: null,
            venue_id: null,
            venue_name: null,
          },
        ],
        total: 2,
      },
      error: null,
    });
    const rpc = vi.fn().mockResolvedValue(query.result);
    clientMocks.createPublicClient.mockReturnValue({ rpc });

    const result = await getPublicMatches({ page: "2", pageSize: "1", status: "played" });

    expect(rpc).toHaveBeenCalledWith(
      "get_public_matches",
      expect.objectContaining({
        p_match_slug: null,
        p_offset: 1,
        p_page_size: 1,
        p_sort_direction: "desc",
        p_status: "played",
      }),
    );
    expect(result).toMatchObject({ page: 2, pageSize: 1, total: 2, totalPages: 2 });
    expect(result.items[0]).toMatchObject({
      awayIsClub: false,
      awayTeam: "Testovací soupeř",
      clubTeamName: "SPARTA Sosnová A",
      homeIsClub: true,
      homeTeam: "SPARTA Sosnová A",
      halftimeAwayScore: 0,
      halftimeHomeScore: 1,
      result: "win",
      season: { name: "2026/27", slug: "2026-27" },
      scoreLabel: "2:1",
      teamIsPubliclyLinkable: true,
    });
    expect(result.items[0]).not.toHaveProperty("created_at");
  });

  it("lists only active teams with an active current team season", async () => {
    const query = createQueryBuilder({
      count: 1,
      data: [
        {
          description: "   ",
          id: "33333333-3333-4333-8333-333333333333",
          image: null,
          name_override: "   ",
          season: {
            id: "11111111-1111-4111-8111-111111111111",
            name: "2026/27",
            slug: "2026-27",
          },
          team: {
            category: "Muži",
            default_image: null,
            description: "A-tým klubu.",
            id: "22222222-2222-4222-8222-222222222222",
            name: "SPARTA Sosnová A",
            slug: "a-tym",
          },
        },
      ],
      error: null,
    });
    clientMocks.createPublicClient.mockReturnValue({ from: vi.fn().mockReturnValue(query) });

    const result = await getPublicTeams({ pageSize: 10 });

    expect(query.eq).toHaveBeenCalledWith("is_active", true);
    expect(query.eq).toHaveBeenCalledWith("season.is_current", true);
    expect(query.eq).toHaveBeenCalledWith("season.status", "active");
    expect(query.eq).toHaveBeenCalledWith("team.status", "active");
    expect(clientMocks.createServerClient).not.toHaveBeenCalled();
    expect(result.items[0]).toMatchObject({
      currentSeason: { name: "2026/27" },
      description: "A-tým klubu.",
      slug: "a-tym",
      teamSeason: {
        id: "33333333-3333-4333-8333-333333333333",
        name: "SPARTA Sosnová A",
      },
    });
  });

  it("returns not-found for a slug outside the active public team query", async () => {
    const query = createQueryBuilder({ data: null, error: null });
    clientMocks.createPublicClient.mockReturnValue({ from: vi.fn().mockReturnValue(query) });

    await expect(getPublicTeamBySlug("neverejny-tym")).rejects.toMatchObject({
      code: "NOT_FOUND",
    });
    expect(query.eq).toHaveBeenCalledWith("slug", "neverejny-tym");
    expect(query.eq).toHaveBeenCalledWith("status", "active");
    expect(clientMocks.createServerClient).not.toHaveBeenCalled();
  });

  it("filters competition entries by the selected team season relation", async () => {
    const query = createQueryBuilder({ count: 0, data: [], error: null });
    clientMocks.createPublicClient.mockReturnValue({ from: vi.fn().mockReturnValue(query) });

    await expect(
      getPublicCompetitionEditions({
        pageSize: 20,
        teamSeasonId: "33333333-3333-4333-8333-333333333333",
      }),
    ).resolves.toMatchObject({ items: [], total: 0 });
    expect(query.eq).toHaveBeenCalledWith(
      "entries.team_season_id",
      "33333333-3333-4333-8333-333333333333",
    );
    expect(query.eq).toHaveBeenCalledWith("competition.status", "active");
    expect(query.eq).toHaveBeenCalledWith("season.status", "active");
    expect(query.eq).toHaveBeenCalledWith("season.is_current", true);
    expect(clientMocks.createServerClient).not.toHaveBeenCalled();
  });

  it("reads only public standings with database position and stored points", async () => {
    const teamQuery = createQueryBuilder({ count: 0, data: [], error: null });
    const opponentQuery = createQueryBuilder({
      count: 1,
      data: [
        {
          drawn: 1,
          goal_difference: 3,
          goals_against: 2,
          goals_for: 5,
          id: "33333333-3333-4333-8333-333333333333",
          lost: 1,
          opponent: { id: "44444444-4444-4444-8444-444444444444", name: "TJ Soupeř" },
          played: 4,
          points: 99,
          position: 7,
          team_season: null,
          won: 2,
        },
      ],
      error: null,
    });
    const from = vi.fn().mockReturnValueOnce(teamQuery).mockReturnValueOnce(opponentQuery);
    clientMocks.createPublicClient.mockReturnValue({ from });

    await expect(
      getPublicStandings({
        competitionEditionId: "44444444-4444-4444-8444-444444444444",
        pageSize: 100,
      }),
    ).resolves.toMatchObject({
      items: [{ position: 7, points: 99, goalDifference: 3, goalsFor: 5, goalsAgainst: 2 }],
      total: 1,
    });

    expect(teamQuery.eq).toHaveBeenCalledWith(
      "competition_edition_id",
      "44444444-4444-4444-8444-444444444444",
    );
    expect(opponentQuery.eq).toHaveBeenCalledWith("is_public", true);
    expect(opponentQuery.order).toHaveBeenCalledWith("position", { ascending: true });
    expect(clientMocks.createServerClient).not.toHaveBeenCalled();
  });

  it("skips public standings whose only related record is hidden by public RLS", async () => {
    const teamQuery = createQueryBuilder({ count: 0, data: [], error: null });
    const opponentQuery = createQueryBuilder({
      count: 1,
      data: [
        {
          drawn: 0,
          goal_difference: 2,
          goals_against: 3,
          goals_for: 5,
          id: "33333333-3333-4333-8333-333333333333",
          lost: 0,
          opponent: { id: "44444444-4444-4444-8444-444444444444", name: "Veřejný soupeř" },
          played: 1,
          points: 3,
          position: 1,
          team_season: null,
          won: 1,
        },
      ],
      error: null,
    });
    const from = vi.fn().mockReturnValueOnce(teamQuery).mockReturnValueOnce(opponentQuery);
    clientMocks.createPublicClient.mockReturnValue({ from });

    const result = await getPublicStandings({
      competitionEditionId: "66666666-6666-4666-8666-666666666666",
      pageSize: 100,
    });

    expect(result).toMatchObject({
      items: [{ displayName: "Veřejný soupeř", position: 1 }],
      total: 1,
    });
    expect(opponentQuery.select).toHaveBeenCalledWith(expect.stringContaining("opponents!inner"), {
      count: "exact",
    });
    expect(opponentQuery.not).toHaveBeenCalledWith("opponent_id", "is", null);
  });

  it("uses the team name when a standings override is null or whitespace and preserves a real override", async () => {
    const teamQuery = createQueryBuilder({
      count: 3,
      data: [null, "  Název upravený  ", "   "].map((nameOverride, index) => ({
        drawn: 0,
        goal_difference: 0,
        goals_against: 0,
        goals_for: 0,
        id: `33333333-3333-4333-8333-33333333333${index}`,
        lost: 0,
        opponent: null,
        played: 0,
        points: 0,
        position: index + 1,
        team_season: {
          id: `44444444-4444-4444-8444-44444444444${index}`,
          name_override: nameOverride,
          team: {
            id: "55555555-5555-4555-8555-555555555555",
            name: `A tým ${index + 1}`,
            slug: `a-tym-${index + 1}`,
          },
        },
        won: 0,
      })),
      error: null,
    });
    const opponentQuery = createQueryBuilder({ count: 0, data: [], error: null });
    const from = vi.fn().mockReturnValueOnce(teamQuery).mockReturnValueOnce(opponentQuery);
    clientMocks.createPublicClient.mockReturnValue({ from });

    const result = await getPublicStandings({
      competitionEditionId: "66666666-6666-4666-8666-666666666666",
      pageSize: 100,
    });

    expect(result.items.map((entry) => entry.displayName)).toEqual([
      "A tým 1",
      "Název upravený",
      "A tým 3",
    ]);
  });

  it("finds the first visible populated edition with one-row edition queries", async () => {
    const editionA = "66666666-6666-4666-8666-666666666666";
    const editionB = "77777777-7777-4777-8777-777777777777";
    const emptyEditionQuery = createQueryBuilder({
      count: null,
      data: [],
      error: null,
    });
    const visibleEditionQuery = createQueryBuilder({
      count: null,
      data: [
        {
          competition_edition_id: editionB,
          team_season: {
            id: "88888888-8888-4888-8888-888888888888",
            team: { id: "99999999-9999-4999-8999-999999999999" },
          },
          opponent: null,
        },
      ],
      error: null,
    });
    const from = vi
      .fn()
      .mockReturnValueOnce(emptyEditionQuery)
      .mockReturnValueOnce(visibleEditionQuery);
    clientMocks.createPublicClient.mockReturnValue({ from });

    const { getFirstVisiblePublicStandingEditionId } = await import("@/data-access/standings");
    await expect(getFirstVisiblePublicStandingEditionId([editionA, editionB])).resolves.toBe(
      editionB,
    );

    expect(from).toHaveBeenCalledTimes(2);
    expect(emptyEditionQuery.eq).toHaveBeenCalledWith("competition_edition_id", editionA);
    expect(visibleEditionQuery.eq).toHaveBeenCalledWith("competition_edition_id", editionB);
    expect(visibleEditionQuery.eq).toHaveBeenCalledWith("is_public", true);
    expect(visibleEditionQuery.or).toHaveBeenCalledWith(
      "team_season.not.is.null,opponent.not.is.null",
    );
    expect(visibleEditionQuery.select).toHaveBeenCalledWith(
      expect.stringContaining("team:teams!inner(id)"),
    );
    expect(visibleEditionQuery.limit).toHaveBeenCalledWith(1);
    expect(clientMocks.createPublicClient).toHaveBeenCalledTimes(1);
  });

  it("preserves the supplied competition order when several editions are populated", async () => {
    const editionA = "66666666-6666-4666-8666-666666666666";
    const editionB = "77777777-7777-4777-8777-777777777777";
    const preferredEditionQuery = createQueryBuilder({
      count: null,
      data: [
        {
          competition_edition_id: editionA,
          team_season: {
            id: "99999999-9999-4999-8999-999999999999",
            team: { id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa" },
          },
          opponent: null,
        },
      ],
      error: null,
    });
    const laterEditionQuery = createQueryBuilder({
      count: null,
      data: [
        {
          competition_edition_id: editionB,
          team_season: null,
          opponent: { id: "88888888-8888-4888-8888-888888888888" },
        },
      ],
      error: null,
    });
    const from = vi
      .fn()
      .mockReturnValueOnce(preferredEditionQuery)
      .mockReturnValueOnce(laterEditionQuery);
    clientMocks.createPublicClient.mockReturnValue({ from });

    const { getFirstVisiblePublicStandingEditionId } = await import("@/data-access/standings");
    await expect(getFirstVisiblePublicStandingEditionId([editionA, editionB])).resolves.toBe(
      editionA,
    );
    expect(from).toHaveBeenCalledTimes(2);
    expect(preferredEditionQuery.eq).toHaveBeenCalledWith("competition_edition_id", editionA);
    expect(preferredEditionQuery.limit).toHaveBeenCalledWith(1);
    expect(laterEditionQuery.limit).toHaveBeenCalledWith(1);
  });

  it("starts all 100 bounded edition reads before awaiting responses and keeps input order", async () => {
    const editions = Array.from(
      { length: 100 },
      (_, index) => `00000000-0000-4000-8000-${String(index).padStart(12, "0")}`,
    );
    const complete: Array<(response: QueryResponse) => void> = [];
    const queries = editions.map(() => {
      const query = createQueryBuilder({ data: [], error: null });
      query.limit.mockImplementation(
        () => new Promise<QueryResponse>((resolve) => complete.push(resolve)),
      );
      return query;
    });
    const from = vi.fn().mockImplementation(() => queries[from.mock.calls.length - 1]);
    clientMocks.createPublicClient.mockReturnValue({ from });

    const { getFirstVisiblePublicStandingEditionId } = await import("@/data-access/standings");
    const selection = getFirstVisiblePublicStandingEditionId(editions);
    expect(from).toHaveBeenCalledTimes(100);
    expect(complete).toHaveLength(100);

    const visibleRow = (editionId: string) => ({
      competition_edition_id: editionId,
      team_season: null,
      opponent: { id: "88888888-8888-4888-8888-888888888888" },
    });
    for (let index = 99; index >= 0; index -= 1) {
      complete[index]({
        data: index === 1 || index === 99 ? [visibleRow(editions[index])] : [],
        error: null,
      });
    }
    await expect(selection).resolves.toBe(editions[1]);
    for (let index = 0; index < 100; index += 1) {
      expect(queries[index].eq).toHaveBeenCalledWith("competition_edition_id", editions[index]);
      expect(queries[index].eq).toHaveBeenCalledWith("is_public", true);
      expect(queries[index].limit).toHaveBeenCalledExactlyOnceWith(1);
    }
  });

  it("keeps an earlier populated edition even when later editions collectively exceed 1,000 rows", async () => {
    const preferredId = "66666666-6666-4666-8666-666666666666";
    const laterId = "77777777-7777-4777-8777-777777777777";
    const preferredQuery = createQueryBuilder({
      data: [
        {
          competition_edition_id: preferredId,
          team_season: null,
          opponent: { id: "88888888-8888-4888-8888-888888888888" },
        },
      ],
      error: null,
    });
    const laterRows = Array.from({ length: 1001 }, () => ({
      competition_edition_id: laterId,
      team_season: null,
      opponent: { id: "99999999-9999-4999-8999-999999999999" },
    }));
    const laterQuery = createQueryBuilder({ data: [], error: null });
    laterQuery.limit.mockImplementation((count: number) =>
      Promise.resolve({ data: laterRows.slice(0, count), error: null }),
    );
    const from = vi.fn().mockReturnValueOnce(preferredQuery).mockReturnValueOnce(laterQuery);
    clientMocks.createPublicClient.mockReturnValue({ from });

    const { getFirstVisiblePublicStandingEditionId } = await import("@/data-access/standings");
    await expect(getFirstVisiblePublicStandingEditionId([preferredId, laterId])).resolves.toBe(
      preferredId,
    );
    expect(from).toHaveBeenCalledTimes(2);
    expect(preferredQuery.limit).toHaveBeenCalledExactlyOnceWith(1);
    expect(laterQuery.limit).toHaveBeenCalledExactlyOnceWith(1);
    expect(preferredQuery.in).not.toHaveBeenCalled();
    expect(laterQuery.in).not.toHaveBeenCalled();
  });

  it("returns null for empty or hidden editions and rejects failed or malformed reads", async () => {
    const editionA = "66666666-6666-4666-8666-666666666666";
    const editionB = "77777777-7777-4777-8777-777777777777";
    const emptyQuery = createQueryBuilder({ data: [], error: null });
    const hiddenQuery = createQueryBuilder({
      data: [{ competition_edition_id: editionB, team_season: null, opponent: null }],
      error: null,
    });
    const from = vi.fn().mockReturnValueOnce(emptyQuery).mockReturnValueOnce(hiddenQuery);
    clientMocks.createPublicClient.mockReturnValue({ from });

    const { getFirstVisiblePublicStandingEditionId } = await import("@/data-access/standings");
    await expect(getFirstVisiblePublicStandingEditionId([editionA, editionB])).resolves.toBeNull();
    expect(from).toHaveBeenCalledTimes(2);

    const errorQuery = createQueryBuilder({
      data: null,
      error: { code: "42501", message: "private database detail" },
    });
    clientMocks.createPublicClient.mockReturnValue({ from: vi.fn().mockReturnValue(errorQuery) });
    await expect(getFirstVisiblePublicStandingEditionId([editionA])).rejects.toMatchObject({
      code: "DATA_ACCESS_FAILED",
      message: "Data se nepodařilo načíst.",
    });

    const malformedQuery = createQueryBuilder({
      data: [{ competition_edition_id: editionA }],
      error: null,
    });
    clientMocks.createPublicClient.mockReturnValue({
      from: vi.fn().mockReturnValue(malformedQuery),
    });
    await expect(getFirstVisiblePublicStandingEditionId([editionA])).rejects.toMatchObject({
      code: "INVALID_DATA",
    });
    await expect(
      getFirstVisiblePublicStandingEditionId(Array(101).fill(editionA)),
    ).rejects.toMatchObject({
      code: "INVALID_INPUT",
    });
  });

  it("převede databázovou chybu na bezpečnou aplikační chybu", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    const query = createQueryBuilder({
      count: null,
      data: null,
      error: { code: "42501", hint: "internal grant detail", message: "permission denied" },
    });
    clientMocks.createPublicClient.mockReturnValue({
      rpc: vi.fn().mockResolvedValue(query.result),
    });

    const promise = getPublicMatches({});

    await expect(promise).rejects.toMatchObject({ code: "DATA_ACCESS_FAILED" });
    await expect(promise).rejects.not.toThrow("permission denied");
    expect(toSafeErrorDto(await promise.catch((error: unknown) => error))).toEqual({
      code: "DATA_ACCESS_FAILED",
      message: "Data se nepodařilo načíst.",
    });
  });

  it("odmítne neplatný slug před vytvořením databázového klienta", async () => {
    await expect(getPublicArticleBySlug("NEPLATNÝ SLUG")).rejects.toBeInstanceOf(ApplicationError);
    expect(clientMocks.createPublicClient).not.toHaveBeenCalled();
  });

  it("odmítne archivní route slug na match write/read boundary před dotazem", async () => {
    await expect(getPublicMatchBySlug("archiv")).rejects.toMatchObject({ code: "INVALID_INPUT" });
    expect(clientMocks.createPublicClient).not.toHaveBeenCalled();
  });

  it("odvodí auditního aktéra z ověřených claims", async () => {
    const auditQuery = createQueryBuilder({
      data: { created_at: "2026-09-04T16:00:00Z", id: 17 },
      error: null,
    });
    const getClaims = vi.fn().mockResolvedValue({
      data: { claims: { sub: "99999999-9999-4999-8999-999999999999" } },
      error: null,
    });
    clientMocks.createServerClient.mockResolvedValue({ auth: { getClaims } });
    clientMocks.createAdminClient.mockReturnValue({ from: vi.fn().mockReturnValue(auditQuery) });

    await expect(
      writeAuditEntry({
        action: "publish",
        metadata: { previousStatus: "draft" },
        resourceId: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
        resourceType: "article",
      }),
    ).resolves.toEqual({ createdAt: "2026-09-04T16:00:00Z", id: 17 });

    expect(getClaims).toHaveBeenCalledOnce();
    expect(auditQuery.insert).toHaveBeenCalledWith(
      expect.objectContaining({ actor_profile_id: "99999999-9999-4999-8999-999999999999" }),
    );
  });

  it("bez ověřených claims nikdy nevytvoří admin klienta", async () => {
    clientMocks.createServerClient.mockResolvedValue({
      auth: { getClaims: vi.fn().mockResolvedValue({ data: { claims: null }, error: null }) },
    });

    await expect(
      writeAuditEntry({ action: "update", resourceType: "site-settings" }),
    ).rejects.toMatchObject({ code: "UNAUTHORIZED" });
    expect(clientMocks.createAdminClient).not.toHaveBeenCalled();
  });
});
