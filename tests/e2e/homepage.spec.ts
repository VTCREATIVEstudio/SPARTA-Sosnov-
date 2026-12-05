import { expect, test } from "@playwright/test";

test("renders the public homepage without empty widgets and with partners", async ({ page }) => {
  await page.goto("/");

  await expect(page.getByRole("heading", { level: 1, name: "SPARTA Sosnová" })).toBeVisible();
  const heroLogo = page.getByRole("main").locator('img[src*="logo-sparta-sosnova-reversed.svg"]');
  await expect(heroLogo).toHaveCount(1);
  await expect(heroLogo).toHaveAttribute("loading", "eager");
  await expect(page.locator("[data-player-photo-placeholder]")).toHaveCount(3);
  await expect(
    page.getByText("Fotografie hráčů doplníme po schválení podkladů a práv."),
  ).toBeVisible();
  await expect(page.getByRole("link", { name: "Domů" })).toHaveAttribute("aria-current", "page");
  await expect(page.getByRole("link", { name: "Poznat klub" })).toHaveAttribute("href", "/klub");
  const hasSyntheticMatchFixture = process.env.MASTER04_REQUIRE_MATCH_QA_FIXTURE === "true";
  if (hasSyntheticMatchFixture) {
    await expect(page.getByRole("heading", { name: "Aktuálně", exact: true })).toBeVisible();
    await expect(page.getByText(/SYNTHETICKÝ TEST MASTER 04/u).first()).toBeVisible();
  }
  for (const name of hasSyntheticMatchFixture
    ? ["Novinky", "Klubové události"]
    : ["Aktuálně", "Novinky", "Klubové události"]) {
    await expect(page.getByRole("heading", { name, exact: true })).toHaveCount(0);
  }

  const partnerItems = page.locator("#partneri").getByRole("listitem");
  await expect(partnerItems).toHaveCount(3);
  await expect(partnerItems.nth(0)).toContainText("Avej VENDING s.r.o.");
  await expect(partnerItems.nth(1)).toContainText("Obec Sosnová");
  await expect(partnerItems.nth(2)).toContainText("VT CREATIVE studio");
  await expect(page.getByRole("link", { name: /Avej VENDING/ })).toHaveAttribute(
    "href",
    "https://www.avejvending.cz/",
  );
  await expect(page.getByRole("link", { name: /Obec Sosnová/ })).toHaveAttribute(
    "rel",
    "noopener noreferrer",
  );
  await expect(page.getByRole("link", { name: /VT CREATIVE/ })).toHaveCount(0);

  const internalLinks = await page
    .locator("a[href^='/'], a[href^='#']")
    .evaluateAll((links) => links.map((link) => link.getAttribute("href")));
  const expectedInternalLinks = new Set([
    "/",
    "/klub",
    "/kontakt",
    "/tymy",
    "/zapasy",
    "/partneri",
    "/hraci",
    "#main-content",
  ]);
  if (hasSyntheticMatchFixture) {
    expectedInternalLinks.add("/zapasy/master04-visual-qa-result");
    expectedInternalLinks.add("/zapasy/master04-visual-qa-scheduled");
  }
  expect(new Set(internalLinks)).toEqual(expectedInternalLinks);
});

test("exposes indexable homepage SEO and blocks internal routes", async ({ page, request }) => {
  await page.goto("/");

  await expect(page.locator("link[rel='canonical']")).toHaveAttribute(
    "href",
    "http://127.0.0.1:3000",
  );
  await expect(page.locator("meta[name='robots']")).toHaveAttribute("content", /index/);
  await expect(page.locator("meta[property='og:image']")).toHaveAttribute(
    "content",
    "http://127.0.0.1:3000/social/opengraph-image.jpg",
  );
  await expect(page.locator("link[rel='icon'][href='/icons/favicon.ico']")).toHaveCount(1);

  const structuredData = await page
    .locator("script[type='application/ld+json']")
    .evaluate((element) => JSON.parse(element.textContent ?? "{}"));
  expect(structuredData).toMatchObject({
    "@type": "SportsOrganization",
    foundingDate: "1965",
    name: "SPARTA Sosnová",
    url: "http://127.0.0.1:3000/",
  });

  const robots = await request.get("/robots.txt");
  const robotsBody = await robots.text();
  expect(robotsBody).toContain("Disallow: /foundation");
  expect(robotsBody).toContain("Disallow: /admin");

  const sitemap = await request.get("/sitemap.xml");
  const sitemapBody = await sitemap.text();
  expect(sitemapBody).toContain("http://127.0.0.1:3000/");
  expect(sitemapBody).not.toContain("/foundation");

  await page.goto("/foundation");
  await expect(page.locator("meta[name='robots']")).toHaveAttribute("content", /noindex/);
});

test("keeps the matches route honest in empty and synthetic populated states", async ({ page }) => {
  expect((await page.goto("/zapasy"))?.status()).toBe(200);
  await expect(page.locator('main [aria-busy="true"]')).toHaveCount(0);
  if (process.env.MASTER04_REQUIRE_MATCH_QA_FIXTURE === "true") {
    await expect(page.getByText(/SYNTHETICKÝ TEST MASTER 04/u).first()).toBeVisible();
    await expect(page.locator("main li > article")).toHaveCount(2);
    await expect(page.locator("meta[name='robots']")).toHaveAttribute("content", "index, follow");
  } else {
    await expect(page.getByText("Další termín není zveřejněn")).toBeVisible();
    await expect(page.getByText("Výsledek není k dispozici")).toBeVisible();
    await expect(page.locator("main article")).toHaveCount(0);
    await expect(page.locator("meta[name='robots']")).toHaveAttribute("content", "noindex, follow");
  }
});

test("preloads only the homepage hero image", async ({ page }) => {
  await page.goto("/");

  const imagePreloads = page.locator("link[rel='preload'][as='image']");
  await expect(imagePreloads).toHaveCount(1);

  const preloadTarget = [
    await imagePreloads.first().getAttribute("href"),
    await imagePreloads.first().getAttribute("imagesrcset"),
  ].join(" ");

  expect(preloadTarget).toContain("homepage-hero.webp");
  expect(preloadTarget).not.toContain("logo-sparta-sosnova-reversed.svg");
});

test("renders an unknown public path in the public shell", async ({ page }) => {
  const response = await page.goto("/neexistujici-stranka");

  expect(response?.status()).toBe(404);
  await expect(
    page.getByRole("heading", { level: 1, name: "Stránka nebyla nalezena." }),
  ).toBeVisible();
  await expect(page.getByRole("banner")).toBeVisible();
  await expect(page.getByRole("contentinfo")).toBeVisible();
  await expect(page.getByRole("link", { name: "Zpět na hlavní stránku" })).toHaveAttribute(
    "href",
    "/",
  );
});

test("supports skip link and mobile menu on the homepage", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.waitForLoadState("networkidle");

  await page.keyboard.press("Tab");
  const skipLink = page.getByRole("link", { name: "Přeskočit na hlavní obsah" });
  await expect(skipLink).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("main")).toBeFocused();

  const toggle = page.getByRole("button", { name: /^(Otevřít|Zavřít) hlavní navigaci$/u });
  await toggle.focus();
  await page.keyboard.press("Enter");
  await expect(toggle).toHaveAttribute("aria-expanded", "true");
  await expect(page.getByRole("link", { name: "Domů" })).toBeFocused();
  const navigation = page.getByRole("navigation", { name: "Hlavní navigace" });
  await expect(navigation.getByRole("link")).toHaveText([
    "Domů",
    "Klub",
    "Týmy",
    "Hráči",
    "Zápasy",
    "Partneři",
    "Kontakt",
  ]);
  await page.keyboard.press("Escape");
  await expect(toggle).toBeFocused();
});

test("primary navigation stays inline above its 64rem breakpoint", async ({ page }) => {
  await page.setViewportSize({ width: 1100, height: 900 });
  await page.goto("/");

  await expect(page.getByRole("button", { name: "Otevřít hlavní navigaci" })).toBeHidden();
  const navigation = page.getByRole("navigation", { name: "Hlavní navigace" });
  await expect(navigation.getByRole("link", { name: "Hráči" })).toBeVisible();
  await expect(navigation.getByRole("link", { name: "Týmy" })).toBeVisible();
});

test("homepage hero removes entrance motion when reduced motion is requested", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");

  await expect(page.locator("[data-homepage-hero-copy]")).toHaveCSS("animation-name", "none");
  await expect(page.locator("[data-homepage-hero-portraits]")).toHaveCSS("animation-name", "none");
});

for (const width of [320, 390, 768, 1440]) {
  test(`homepage has no page-level horizontal overflow at ${width} px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/");

    const hasHorizontalOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    );
    expect(hasHorizontalOverflow).toBe(false);
  });
}
