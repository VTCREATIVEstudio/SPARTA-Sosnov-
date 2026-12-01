import { createServer } from "node:http";

const now = Date.now();
const day = 24 * 60 * 60 * 1000;
const uuid = (value) => "00000000-0000-4000-8000-" + value.toString(16).padStart(12, "0");

function fixtureMatch({ index, kickoffAt, slug, status, clubSide = "home", longText = false }) {
  const played = status === "played";
  const longOpponent = longText ? "Soupeř " + "M".repeat(140) : "Soupeř FC";
  return {
    away_score: played ? 1 : null,
    halftime_away_score: played && status === "played" ? 0 : null,
    club_side: clubSide,
    competition_name_snapshot: longText ? "Soutěž " + "N".repeat(100) : "Okresní přebor",
    competition_edition_id: uuid(1),
    home_score: played ? 2 : null,
    halftime_home_score: played && status === "played" ? 1 : null,
    id: uuid(index + 10),
    kickoff_at: kickoffAt,
    opponent_id: uuid(2),
    opponent_name_snapshot: longOpponent,
    public_note: null,
    season_name_snapshot: "2026/27",
    season_slug: longText ? null : "2026-27",
    slug,
    status,
    team_id: uuid(4),
    team_is_publicly_linkable: true,
    team_name_snapshot: "SPARTA Sosnová A",
    team_season_id: uuid(3),
    team_slug: "a-tym",
    venue_city: longText ? null : "Sosnová",
    venue_id: longText ? null : uuid(5),
    venue_name: longText ? null : "Hřiště",
  };
}

const scheduled = fixtureMatch({
  index: 1,
  kickoffAt: new Date(now + 7 * day).toISOString(),
  longText: true,
  slug: "t024-e2e-scheduled",
  status: "scheduled",
});
const played = fixtureMatch({
  index: 2,
  kickoffAt: new Date(now - day).toISOString(),
  slug: "t024-e2e-played",
  status: "played",
});
const postponedUpcoming = fixtureMatch({
  index: 30,
  kickoffAt: new Date(now + 8 * day).toISOString(),
  slug: "t024-e2e-postponed-upcoming",
  status: "postponed",
});
const cancelledUpcoming = fixtureMatch({
  index: 31,
  kickoffAt: new Date(now + 9 * day).toISOString(),
  slug: "t024-e2e-cancelled-upcoming",
  status: "cancelled",
});
const archive = Array.from({ length: 21 }, (_, index) =>
  fixtureMatch({
    clubSide: index % 2 === 0 ? "home" : "away",
    index: index + 3,
    kickoffAt: new Date(now - (index + 2) * day).toISOString(),
    longText: index === 20,
    slug: "t024-e2e-archive-" + (index + 1),
    status: ["played", "postponed", "cancelled", "abandoned"][index % 4],
  }),
);
const matches = [scheduled, postponedUpcoming, cancelledUpcoming, played, ...archive];

function sendJson(response, status, body, headers = {}) {
  response.writeHead(status, { "content-type": "application/json", ...headers });
  response.end(JSON.stringify(body));
}

const server = createServer(async (request, response) => {
  const url = new URL(request.url || "/", "http://127.0.0.1");
  if (url.pathname === "/health") {
    response.writeHead(204);
    response.end();
    return;
  }
  if (url.pathname !== "/rest/v1/rpc/get_public_matches" || request.method !== "POST") {
    sendJson(response, 404, { message: "Fixture endpoint not found" });
    return;
  }

  let body = "";
  for await (const chunk of request) body += chunk;
  const parameters = body ? JSON.parse(body) : {};
  const slug = parameters.p_match_slug;
  let rows = slug ? matches.filter((match) => match.slug === slug) : [...matches];
  const status = parameters.p_status;
  const from = parameters.p_from;
  const to = parameters.p_to;
  const teamSeasonId = parameters.p_team_season_id;
  const competitionEditionId = parameters.p_competition_edition_id;
  if (status) rows = rows.filter((match) => match.status === status);
  if (from) rows = rows.filter((match) => Date.parse(match.kickoff_at) >= Date.parse(from));
  if (to) rows = rows.filter((match) => Date.parse(match.kickoff_at) <= Date.parse(to));
  if (teamSeasonId) rows = rows.filter((match) => match.team_season_id === teamSeasonId);
  if (competitionEditionId) {
    rows = rows.filter((match) => match.competition_edition_id === competitionEditionId);
  }

  const ascending = parameters.p_sort_direction === "asc";
  rows.sort((left, right) => {
    const direction = ascending ? 1 : -1;
    return (
      direction * (Date.parse(left.kickoff_at) - Date.parse(right.kickoff_at)) ||
      left.id.localeCompare(right.id)
    );
  });

  const start = Math.min(Math.max(Number(parameters.p_offset) || 0, 0), 1_000_000);
  const pageSize = Math.min(Math.max(Number(parameters.p_page_size) || 20, 1), 100);
  sendJson(response, 200, { items: rows.slice(start, start + pageSize), total: rows.length });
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
