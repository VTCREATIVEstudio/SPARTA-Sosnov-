import { expect, test } from "@playwright/test";

test("renders the public homepage with verified empty states and partners", async ({ page }) => {
  await page.goto("/");
  const introSkip = page.getByRole("button", { name: "Přeskočit intro a přejít na web" });
  if (await introSkip.isVisible()) {
    await introSkip.click();
  }

  await expect(page.getByRole("heading", { level: 1, name: "SPARTA Sosnová" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Domů" })).toHaveAttribute("aria-current", "page");
  await expect(page.getByText("Další zápas zatím není potvrzen")).toBeVisible();
  await expect(page.getByText("Poslední výsledek není k dispozici")).toBeVisible();
  await expect(page.getByText("Zatím bez novinek")).toBeVisible();
  await expect(page.getByText("Žádné nadcházející události")).toBeVisible();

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
  expect(new Set(internalLinks)).toEqual(
    new Set([
      "/",
      "/klub",
      "/galerie",
      "/kontakt",
      "/statistiky",
      "/tabulka",
      "/tymy",
      "/zapasy",
      "/#aktualne",
      "/novinky",
      "/partneri",
      "#aktualne",
      "#main-content",
    ]),
  );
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

test("preloads only the homepage hero image", async ({ page }) => {
  await page.goto("/");

  const imagePreloads = page.locator("link[rel='preload'][as='image']");
  await expect(imagePreloads).toHaveCount(1);

  const preloadTarget = [
    await imagePreloads.first().getAttribute("href"),
    await imagePreloads.first().getAttribute("imagesrcset"),
  ].join(" ");

  expect(preloadTarget).toContain("tymova-fotografie.jpeg");
  expect(preloadTarget).not.toContain("logo-sparta-sosnova-reversed.svg");
});

test("skips the graphic intro and exposes the accessible photo controls", async ({ page }) => {
  await page.goto("/");

  const intro = page.getByRole("region", { name: "Krátká grafická animace klubu" });
  await expect(intro).toBeVisible();
  await expect(
    intro.getByRole("button", { name: "Přeskočit intro a přejít na web" }),
  ).toBeVisible();
  await intro.getByRole("button", { name: "Přeskočit intro a přejít na web" }).click();
  await expect(intro).toBeHidden();
  await expect(page.getByRole("heading", { level: 1, name: "SPARTA Sosnová" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Aktuálně v klubu" })).toBeFocused();

  await page
    .getByRole("button", {
      name: "Fotografie 2: Hráč SPARTA Sosnová vede míč během fotbalové hry.",
    })
    .click();
  await expect(
    page.getByRole("button", {
      name: "Fotografie 2: Hráč SPARTA Sosnová vede míč během fotbalové hry.",
    }),
  ).toHaveAttribute("aria-current", "true");
  await expect(
    page.getByRole("img", { name: "Hráč SPARTA Sosnová vede míč během fotbalové hry." }),
  ).toBeVisible();

  const pause = page.getByRole("button", { name: "Pozastavit střídání fotografií" });
  await pause.click();
  await expect(page.getByRole("button", { name: "Spustit střídání fotografií" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
});

test("respects reduced motion by skipping intro and disabling automatic rotation", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");

  await expect(page.getByRole("region", { name: "Krátká grafická animace klubu" })).toHaveCount(0);
  await expect(
    page.getByRole("button", {
      name: "Automatické střídání je vypnuto podle nastavení omezení pohybu",
    }),
  ).toBeDisabled();
  await expect(page.getByText("Automatické střídání je vypnuté")).toBeVisible();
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

  await page.keyboard.press("Tab");
  const skipLink = page.getByRole("link", { name: "Přeskočit na hlavní obsah" });
  await expect(skipLink).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("main")).toBeFocused();

  const toggle = page.getByRole("button", { name: "Otevřít hlavní navigaci" });
  await toggle.click();
  await expect(page.getByRole("link", { name: "Domů" })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(toggle).toBeFocused();
});

test("primary navigation stays inline above its 64rem breakpoint", async ({ page }) => {
  await page.setViewportSize({ width: 1100, height: 900 });
  await page.goto("/");

  await expect(page.getByRole("button", { name: "Otevřít hlavní navigaci" })).toBeHidden();
  const navigation = page.getByRole("navigation", { name: "Hlavní navigace" });
  await expect(navigation.getByRole("link", { name: "Hráči" })).toHaveCount(0);
  await expect(navigation.getByRole("link", { name: "Týmy" })).toBeVisible();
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
