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

import { getPublicArticleBySlug } from "@/data-access/articles";
import { writeAuditEntry } from "@/data-access/audit";
import { getPublicCompetitionEditions } from "@/data-access/competitions";
import { getPublicMatches } from "@/data-access/matches";
import { getPublicClubPageByKey, getPublicClubPageBySlug } from "@/data-access/site";
import { getPublicTeamBySlug, getPublicTeams } from "@/data-access/teams";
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
    insert: vi.fn(),
    limit: vi.fn(),
    lte: vi.fn(),
    maybeSingle: vi.fn(),
    order: vi.fn(),
    or: vi.fn(),
    range: vi.fn(),
    select: vi.fn(),
    single: vi.fn(),
    update: vi.fn(),
  };

  for (const method of [
    builder.delete,
    builder.eq,
    builder.from,
    builder.gte,
    builder.insert,
    builder.lte,
    builder.order,
    builder.or,
    builder.select,
    builder.update,
  ]) {
    method.mockReturnValue(builder);
  }

  builder.limit.mockResolvedValue(response);
  builder.maybeSingle.mockResolvedValue(response);
  builder.range.mockResolvedValue(response);
  builder.single.mockResolvedValue(response);

  return builder;
}

describe("data-access integration contracts", () => {
  beforeEach(() => {
    vi.clearAllMocks();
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
      count: 1,
      data: [
        {
          away_score: 1,
          club_side: "home",
          competition_edition: {
            display_name: "Testovací soutěž 2026/27",
            id: "55555555-5555-4555-8555-555555555555",
            season: { name: "2026/27", slug: "2026-27" },
          },
          home_score: 2,
          id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
          kickoff_at: "2026-09-01T15:00:00Z",
          opponent: { id: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb", name: "Testovací soupeř" },
          public_note: null,
          slug: "testovaci-zapas",
          status: "played",
          team_season: {
            id: "33333333-3333-4333-8333-333333333333",
            name_override: null,
            team: {
              id: "22222222-2222-4222-8222-222222222222",
              name: "SPARTA Sosnová A",
              slug: "a-tym",
            },
          },
          venue: null,
        },
      ],
      error: null,
    });
    clientMocks.createPublicClient.mockReturnValue({ from: vi.fn().mockReturnValue(query) });

    const result = await getPublicMatches({ page: "2", pageSize: "1", status: "played" });

    expect(query.eq).toHaveBeenCalledWith("is_public", true);
    expect(query.eq).toHaveBeenCalledWith("status", "played");
    expect(query.order).toHaveBeenNthCalledWith(1, "kickoff_at", { ascending: false });
    expect(query.order).toHaveBeenNthCalledWith(2, "id", { ascending: true });
    expect(query.range).toHaveBeenCalledWith(1, 1);
    expect(result).toMatchObject({ page: 2, pageSize: 1, total: 1, totalPages: 1 });
    expect(result.items[0]).toMatchObject({
      awayIsClub: false,
      awayTeam: "Testovací soupeř",
      clubTeamName: "SPARTA Sosnová A",
      homeIsClub: true,
      homeTeam: "SPARTA Sosnová A",
      result: "win",
      season: { name: "2026/27", slug: "2026-27" },
      scoreLabel: "2:1",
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

  it("převede databázovou chybu na bezpečnou aplikační chybu", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    const query = createQueryBuilder({
      count: null,
      data: null,
      error: { code: "42501", hint: "internal grant detail", message: "permission denied" },
    });
    clientMocks.createPublicClient.mockReturnValue({ from: vi.fn().mockReturnValue(query) });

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
