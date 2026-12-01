import { createServer } from "node:http";

const ids = {
  season: "00000000-0000-4000-8000-000000000001",
  clubSeason: "00000000-0000-4000-8000-000000000002",
  club: "00000000-0000-4000-8000-000000000003",
  edition: "00000000-0000-4000-8000-000000000004",
};

const season = { id: ids.season, name: "2026/27", slug: "2026-27", starts_on: "2026-07-01" };
const club = { id: ids.club, name: "SPARTA Sosnová A", slug: "a-tym" };
const teamSeasons = [
  {
    id: ids.clubSeason,
    name_override: null,
    description: null,
    image: null,
    season: { id: ids.season, name: season.name, slug: season.slug },
    team: { ...club, category: "senior", description: null, default_image: null },
  },
];

const editions = [
  {
    id: ids.edition,
    display_name: "A test EMPTY",
    external_url: null,
    competition: {
      id: "00000000-0000-4000-8000-000000000005",
      name: "Prázdný fixture",
      slug: "t025-empty-league",
    },
    season,
    entries: [{ team_season_id: ids.clubSeason }],
  },
  {
    id: "00000000-0000-4000-8000-000000000007",
    display_name: "Okresní přebor",
    external_url: null,
    competition: {
      id: "00000000-0000-4000-8000-000000000008",
      name: "Okresní přebor",
      slug: "t025-fixture-league",
    },
    season,
    entries: [{ team_season_id: ids.clubSeason }],
  },
];

function entry({
  id,
  position,
  name,
  points,
  goalsFor,
  goalsAgainst,
  clubTeam = false,
  isPublic = true,
}) {
  return {
    id,
    position,
    played: 10,
    won: 8,
    drawn: 1,
    lost: 1,
    goals_for: goalsFor,
    goals_against: goalsAgainst,
    goal_difference: goalsFor - goalsAgainst,
    points,
    team_season: clubTeam ? { id: ids.clubSeason, name_override: null, team: club } : null,
    opponent: clubTeam ? null : { id: "00000000-0000-4000-8000-000000000006", name },
    fixturePublic: isPublic,
  };
}

const standingEntries = [
  entry({
    id: "00000000-0000-4000-8000-000000000011",
    position: 1,
    name: "Soupeř na prvním místě",
    points: 24,
    goalsFor: 31,
    goalsAgainst: 12,
  }),
  entry({
    id: "00000000-0000-4000-8000-000000000012",
    position: 2,
    name: "SPARTA Sosnová A",
    points: 30,
    goalsFor: 28,
    goalsAgainst: 17,
    clubTeam: true,
  }),
  entry({
    id: "00000000-0000-4000-8000-000000000013",
    position: 3,
    name: "Soupeř na třetím místě",
    points: 21,
    goalsFor: 19,
    goalsAgainst: 16,
  }),
  entry({
    id: "00000000-0000-4000-8000-000000000014",
    position: 4,
    name: "Soukromý tým",
    points: 18,
    goalsFor: 16,
    goalsAgainst: 18,
    isPublic: false,
  }),
];

function sendJson(response, status, body, headers = {}) {
  response.writeHead(status, { "content-type": "application/json", ...headers });
  response.end(JSON.stringify(body));
}

const server = createServer((request, response) => {
  const url = new URL(request.url || "/", "http://127.0.0.1");
  if (url.pathname === "/health") {
    response.writeHead(204);
    response.end();
    return;
  }

  const resource = url.pathname.split("/").at(-1);
  let rows;
  if (resource === "team_seasons") rows = teamSeasons;
  else if (resource === "competition_editions") rows = editions;
  else if (resource === "standing_entries") {
    const editionFilter = url.searchParams.get("competition_edition_id") || "";
    const editionId = editionFilter.replace(/^eq\./, "");
    rows =
      url.searchParams.get("is_public") === "eq.true"
        ? standingEntries.filter((row) => row.fixturePublic)
        : standingEntries;
    if (url.searchParams.get("team_season_id") === "not.is.null") {
      rows = rows.filter((row) => row.team_season !== null);
    }
    if (url.searchParams.get("opponent_id") === "not.is.null") {
      rows = rows.filter((row) => row.opponent !== null);
    }
    rows = rows.map((row) => {
      const publicRecord = { ...row };
      delete publicRecord.fixturePublic;
      return publicRecord;
    });
    rows = [...rows].sort(
      (left, right) => left.position - right.position || left.id.localeCompare(right.id),
    );
    if (editionId !== "00000000-0000-4000-8000-000000000007") rows = [];
  } else {
    sendJson(response, 404, { message: "T025 fixture endpoint not found" });
    return;
  }

  const count = rows.length;
  const offset = Number(url.searchParams.get("offset") || 0);
  const limit = Number(url.searchParams.get("limit") || count || 100);
  const page = rows.slice(offset, offset + limit);
  const range = page.length
    ? offset + "-" + (offset + page.length - 1) + "/" + count
    : "*/" + count;
  sendJson(response, 200, page, { "content-range": range });
});

const port = Number(process.env.T035_FIXTURE_PORT ?? 0);
if (!Number.isInteger(port) || port < 0 || port > 65535) throw new Error("invalid fixture port");
server.listen(port, "127.0.0.1", () => {
  const address = server.address();
  if (!address || typeof address === "string") throw new Error("fixture listener did not bind TCP");
  console.log(`T035_FIXTURE_READY=${address.port}`);
});
for (const signal of ["SIGINT", "SIGTERM"]) {
  process.on(signal, () => server.close(() => process.exit(0)));
}
