// @vitest-environment node

import { beforeEach, describe, expect, it, vi } from "vitest";

const fake = vi.hoisted(() => ({
  calls: [] as { table: string; filters: [string, unknown][]; ors: string[] }[],
  memberships: [] as unknown[],
  teamSeasons: [] as unknown[],
}));

vi.mock("@/lib/supabase/public", () => ({
  createSupabasePublicClient: () => ({
    from: (table: string) => {
      const call = { table, filters: [] as [string, unknown][], ors: [] as string[] };
      fake.calls.push(call);
      let from = 0;
      let to = 99;
      const query = {
        select: () => query,
        eq: (field: string, value: unknown) => {
          call.filters.push([field, value]);
          return query;
        },
        in: (field: string, value: unknown) => {
          call.filters.push([field, value]);
          return query;
        },
        or: (value: string) => {
          call.ors.push(value);
          return query;
        },
        order: () => query,
        range: (start: number, end: number) => {
          from = start;
          to = end;
          return query;
        },
        then: (resolve: (result: { data: unknown[]; error: null }) => unknown) => {
          const source = table === "team_seasons" ? fake.teamSeasons : fake.memberships;
          const slug = call.filters.find(([field]) => field === "player.slug")?.[1];
          const data = (
            slug
              ? source.filter((row) => (row as { player: { slug: string } }).player.slug === slug)
              : source
          ).slice(from, to + 1);
          return Promise.resolve({ data, error: null }).then(resolve);
        },
      };
      return query;
    },
  }),
}));

import { getPublicPlayerBySlug, getPublicPlayers } from "@/data-access/players";

const seasonA = "33333333-3333-4333-8333-333333333333";
const seasonB = "44444444-4444-4444-8444-444444444444";

function membership(index: number, teamSeasonId = seasonA, slug = `player-${index}`) {
  return {
    display_order: index,
    id: `55555555-5555-4555-8555-${String(index).padStart(12, "0")}`,
    is_captain: index === 1,
    jersey_number: index,
    player: { display_name: `Player ${index}`, photo: null, slug },
    position: "midfielder",
    team_season_id: teamSeasonId,
  };
}

beforeEach(() => {
  fake.calls.length = 0;
  fake.teamSeasons = [
    {
      display_order: 20,
      id: seasonA,
      name_override: null,
      season: { name: "2026/27" },
      team: { name: "A tým", slug: "a-tym" },
    },
    {
      display_order: 10,
      id: seasonB,
      name_override: "B tým",
      season: { name: "2026/27" },
      team: { name: "B", slug: "b-tym" },
    },
  ];
  fake.memberships = [];
});

describe("players public repository", () => {
  it("deduplicates a player, keeps all current memberships and exposes only allowlisted fields", async () => {
    fake.memberships = [membership(1), membership(2, seasonB, "player-1")];
    const players = await getPublicPlayers();
    expect(players).toHaveLength(1);
    expect(players[0].memberships.map((item) => item.teamSlug)).toEqual(["b-tym", "a-tym"]);
    expect(Object.keys(players[0]).sort()).toEqual(["displayName", "memberships", "photo", "slug"]);
    expect(Object.keys(players[0].memberships[0]).sort()).toEqual([
      "isCaptain",
      "jerseyNumber",
      "position",
      "seasonName",
      "teamName",
      "teamSlug",
    ]);
    expect(fake.calls.find((call) => call.table === "player_team_memberships")?.filters).toEqual(
      expect.arrayContaining([
        ["status", "active"],
        ["player.publication_status", "published"],
      ]),
    );
    expect(fake.calls.find((call) => call.table === "player_team_memberships")?.ors).toEqual([
      expect.stringMatching(/^starts_on\.is\.null,starts_on\.lte\.\d{4}-\d{2}-\d{2}$/),
      expect.stringMatching(/^ends_on\.is\.null,ends_on\.gte\.\d{4}-\d{2}-\d{2}$/),
    ]);
  });

  it("fetches all bounded pages instead of silently truncating the list", async () => {
    fake.teamSeasons = fake.teamSeasons.slice(0, 1);
    fake.memberships = Array.from({ length: 101 }, (_, index) => membership(index + 1));
    expect(await getPublicPlayers()).toHaveLength(101);
    expect(fake.calls.filter((call) => call.table === "player_team_memberships")).toHaveLength(2);
  });

  it("returns 404 for a player without a current membership", async () => {
    await expect(getPublicPlayerBySlug("no-current-membership")).rejects.toMatchObject({
      code: "NOT_FOUND",
    });
    await expect(getPublicPlayerBySlug("INVALID_SLUG")).rejects.toMatchObject({
      code: "INVALID_INPUT",
    });
  });
});
