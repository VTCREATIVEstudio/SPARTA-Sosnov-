import { createServer } from "node:http";

const main = {
  id: "11111111-1111-4111-8111-111111111111",
  name: "Hlavní partner",
  slug: "hlavni-partner",
  display_order: 10,
  is_active: true,
};
const official = {
  id: "22222222-2222-4222-8222-222222222222",
  name: "Oficiální partner",
  slug: "oficialni-partner",
  display_order: 20,
  is_active: true,
};
const partners = [
  {
    name: "VT CREATIVE studio",
    slug: "vt-creative-studio",
    display_order: 30,
    tier: official,
    is_active: true,
    website_url: null,
  },
  {
    name: "Obec Sosnová",
    slug: "obec-sosnova",
    display_order: 20,
    tier: official,
    is_active: true,
    website_url: "https://www.sosnova.org/",
  },
  {
    name: "Avej VENDING s.r.o.",
    slug: "avej-vending",
    display_order: 10,
    tier: main,
    is_active: true,
    website_url: "https://www.avejvending.cz/",
  },
  { name: "Neaktivní partner", slug: "neaktivni", display_order: 0, tier: main, is_active: false },
  {
    name: "Avej VENDING s.r.o.",
    slug: "avej-vending",
    display_order: 0,
    tier: { ...main, is_active: false },
    is_active: true,
    website_url: "https://www.avejvending.cz/",
  },
];

const server = createServer((request, response) => {
  const url = new URL(request.url || "/", "http://127.0.0.1");
  if (url.pathname === "/health") {
    response.writeHead(204).end();
    return;
  }
  if (url.pathname !== "/rest/v1/partners") {
    response.writeHead(404).end();
    return;
  }
  let rows = partners;
  if (url.searchParams.get("is_active") === "eq.true") {
    rows = rows.filter((item) => item.is_active);
  }
  if (url.searchParams.get("partner_tiers.is_active") === "eq.true") {
    rows = rows.filter((item) => item.tier.is_active);
  }
  rows = [...rows].sort(
    (a, b) => a.tier.display_order - b.tier.display_order || a.display_order - b.display_order,
  );
  const offset = Number(url.searchParams.get("offset") || 0);
  const limit = Number(url.searchParams.get("limit") || 100);
  const result = rows.slice(offset, offset + limit).map((item, index) => ({
    id: `33333333-3333-4333-8333-${String(index + 1).padStart(12, "0")}`,
    name: item.name,
    slug: item.slug,
    description: null,
    website_url: item.website_url,
    display_order: item.display_order,
    tier: {
      id: item.tier.id,
      name: item.tier.name,
      slug: item.tier.slug,
      display_order: item.tier.display_order,
    },
    logo: null,
  }));
  const range = result.length
    ? `${offset}-${offset + result.length - 1}/${rows.length}`
    : `*/${rows.length}`;
  response.writeHead(200, { "content-type": "application/json", "content-range": range });
  response.end(JSON.stringify(result));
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
