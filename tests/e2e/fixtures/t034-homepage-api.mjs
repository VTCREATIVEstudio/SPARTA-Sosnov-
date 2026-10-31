import { createServer } from "node:http";

const partners = [
  {
    id: "00000000-0000-4000-8000-000000000101",
    name: "Avej VENDING s.r.o.",
    slug: "avej-vending",
    description: null,
    website_url: "https://www.avejvending.cz/",
    display_order: 1,
    tier: {
      id: "00000000-0000-4000-8000-000000000201",
      name: "Hlavní partneři",
      slug: "hlavni-partner",
      display_order: 1,
    },
    logo: null,
  },
  {
    id: "00000000-0000-4000-8000-000000000102",
    name: "Obec Sosnová",
    slug: "obec-sosnova",
    description: null,
    website_url: "https://www.sosnova.org/",
    display_order: 2,
    tier: {
      id: "00000000-0000-4000-8000-000000000202",
      name: "Partneři",
      slug: "oficialni-partner",
      display_order: 2,
    },
    logo: null,
  },
  {
    id: "00000000-0000-4000-8000-000000000103",
    name: "VT CREATIVE studio",
    slug: "vt-creative-studio",
    description: null,
    website_url: null,
    display_order: 3,
    tier: {
      id: "00000000-0000-4000-8000-000000000202",
      name: "Partneři",
      slug: "oficialni-partner",
      display_order: 2,
    },
    logo: null,
  },
];

const siteSettings = {
  official_name: "SPARTA Sosnová",
  founded_year: 1965,
  default_meta_title: "SPARTA Sosnová — oficiální klubový web",
  default_meta_description:
    "Oficiální web fotbalového klubu SPARTA Sosnová. Zápasy, výsledky, novinky a dění v klubu.",
  contact: {},
  social_links: [],
  featured_article_id: null,
  featured_gallery_id: null,
  favicon: null,
};

function sendJson(response, status, body, headers = {}) {
  response.writeHead(status, { "content-type": "application/json", ...headers });
  response.end(JSON.stringify(body));
}

const server = createServer(async (request, response) => {
  const url = new URL(request.url || "/", "http://127.0.0.1:54332");
  if (url.pathname === "/health") {
    response.writeHead(204);
    response.end();
    return;
  }

  if (url.pathname === "/rest/v1/site_settings" && request.method === "GET") {
    sendJson(response, 200, siteSettings);
    return;
  }

  if (url.pathname === "/rest/v1/partners" && request.method === "GET") {
    sendJson(response, 200, partners, {
      "content-range": `0-${partners.length - 1}/${partners.length}`,
    });
    return;
  }

  if (
    [
      "/rest/v1/articles",
      "/rest/v1/events",
      "/rest/v1/teams",
      "/rest/v1/team_seasons",
      "/rest/v1/competition_editions",
      "/rest/v1/standing_entries",
      "/rest/v1/players",
      "/rest/v1/galleries",
    ].includes(url.pathname) &&
    request.method === "GET"
  ) {
    sendJson(response, 200, [], { "content-range": "*/0" });
    return;
  }

  if (url.pathname === "/rest/v1/rpc/get_public_matches" && request.method === "POST") {
    request.resume();
    sendJson(response, 200, { items: [], total: 0 });
    return;
  }

  sendJson(response, 404, { message: "T034 local homepage fixture endpoint not found" });
});

server.listen(54332, "127.0.0.1");

for (const signal of ["SIGINT", "SIGTERM"]) {
  process.on(signal, () => server.close(() => process.exit(0)));
}
