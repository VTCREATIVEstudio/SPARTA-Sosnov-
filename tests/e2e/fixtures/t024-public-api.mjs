import { createServer } from "node:http";

const now = Date.now();
const day = 24 * 60 * 60 * 1000;
const uuid = (value) => "00000000-0000-4000-8000-" + value.toString(16).padStart(12, "0");

function fixtureMatch({ index, kickoffAt, slug, status, clubSide = "home", longText = false }) {
  const played = status === "played";
  const longOpponent = longText ? "Soupeř " + "M".repeat(140) : "Soupeř FC";
  return {
    away_score: played ? 1 : null,
    club_side: clubSide,
    competition_edition: {
      display_name: longText ? "Soutěž " + "N".repeat(100) : "Okresní přebor",
      id: uuid(1),
      season: longText ? null : { name: "2026/27", slug: "2026-27" },
    },
    home_score: played ? 2 : null,
    id: uuid(index + 10),
    kickoff_at: kickoffAt,
    opponent: { id: uuid(2), name: longOpponent },
    public_note: null,
    slug,
    status,
    team_season: {
      id: uuid(3),
      name_override: null,
      team: { id: uuid(4), name: "SPARTA Sosnová A", slug: "a-tym" },
    },
    venue: longText
      ? { city: null, id: uuid(5), name: "Hřiště " + "V".repeat(100) }
      : { city: "Sosnová", id: uuid(5), name: "Hřiště" },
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
const matches = [scheduled, played, ...archive];

function filterValue(url, key, prefix) {
  const value = url.searchParams.get(key);
  return value && value.startsWith(prefix) ? value.slice(prefix.length) : undefined;
}

function sendJson(response, status, body, headers = {}) {
  response.writeHead(status, { "content-type": "application/json", ...headers });
  response.end(JSON.stringify(body));
}

const server = createServer((request, response) => {
  const url = new URL(request.url || "/", "http://127.0.0.1:54324");
  if (url.pathname === "/health") {
    response.writeHead(204);
    response.end();
    return;
  }
  if (url.pathname !== "/rest/v1/matches" || request.method !== "GET") {
    sendJson(response, 404, { message: "Fixture endpoint not found" });
    return;
  }

  const slug = filterValue(url, "slug", "eq.");
  let rows = slug ? matches.filter((match) => match.slug === slug) : [...matches];
  const status = filterValue(url, "status", "eq.");
  const from = filterValue(url, "kickoff_at", "gte.");
  const to = filterValue(url, "kickoff_at", "lte.");
  if (status) rows = rows.filter((match) => match.status === status);
  if (from) rows = rows.filter((match) => Date.parse(match.kickoff_at) >= Date.parse(from));
  if (to) rows = rows.filter((match) => Date.parse(match.kickoff_at) <= Date.parse(to));

  const order = url.searchParams.get("order") || "kickoff_at.desc,id.asc";
  const ascending = order.split(",")[0].endsWith(".asc");
  rows.sort((left, right) => {
    const direction = ascending ? 1 : -1;
    return direction * (Date.parse(left.kickoff_at) - Date.parse(right.kickoff_at));
  });

  const range = /^(\d+)-(\d+)$/.exec(request.headers.range || "");
  const start = range
    ? Number.parseInt(range[1], 10)
    : Number.parseInt(url.searchParams.get("offset") || "0", 10) || 0;
  const end = range
    ? Number.parseInt(range[2], 10)
    : start + (Number.parseInt(url.searchParams.get("limit") || "20", 10) || 20) - 1;
  const pageRows = rows.slice(start, end + 1);
  const contentRange = pageRows.length
    ? start + "-" + (start + pageRows.length - 1) + "/" + rows.length
    : "*/" + rows.length;
  sendJson(response, 200, pageRows, { "content-range": contentRange });
});

server.listen(54324, "127.0.0.1");

for (const signal of ["SIGINT", "SIGTERM"]) {
  process.on(signal, () => server.close(() => process.exit(0)));
}
