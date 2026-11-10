import { expect, test } from "@playwright/test";

test("players list and detail show current verified identity and SEO", async ({
  page,
  request,
}) => {
  expect((await page.goto("/hraci"))?.status()).toBe(200);
  await expect(page.getByRole("heading", { level: 1, name: "Hráči" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Profil hráče Michal Podroužek" })).toBeVisible();
  await expect(page.locator("link[rel='canonical']")).toHaveAttribute(
    "href",
    "http://127.0.0.1:3000/hraci",
  );
  await page.getByRole("link", { name: "Profil hráče Michal Podroužek" }).click();
  await expect(page).toHaveURL("/hraci/michal-podrouzek");
  await expect(page.getByRole("heading", { level: 1, name: "Michal Podroužek" })).toBeVisible();
  await expect(page.getByText("Číslo dresu 11")).toBeVisible();
  await expect(page.getByText("Kapitán")).toBeVisible();
  // Verify the canonical in the direct detail response after testing client navigation.
  await page.reload();
  await expect(page.locator("link[rel='canonical']")).toHaveAttribute(
    "href",
    "http://127.0.0.1:3000/hraci/michal-podrouzek",
  );
  await expect(page.locator("meta[name='robots']")).toHaveAttribute("content", "index, follow");
  await expect(
    page.getByRole("navigation", { name: "Hlavní navigace" }).locator("a[aria-current='page']"),
  ).toHaveText("Hráči");
  await expect(page.getByRole("heading", { name: "Statistiky" })).toHaveCount(0);

  const sitemap = await (await request.get("/sitemap.xml")).text();
  expect(sitemap).toContain("<loc>http://127.0.0.1:3000/hraci</loc>");
  expect(sitemap).toContain("<loc>http://127.0.0.1:3000/hraci/michal-podrouzek</loc>");
  expect(sitemap).not.toContain("/hraci/neexistujici-hrac");
});

test("unknown and invalid players return 404", async ({ page, request }) => {
  for (const path of ["/hraci/neexistujici-hrac", "/hraci/NEPLATNY-SLUG"]) {
    expect((await request.get(path)).status()).toBe(404);
  }
  expect((await page.goto("/hraci/neexistujici-hrac"))?.status()).toBe(404);
  await expect(page.getByRole("heading", { name: "Stránka nebyla nalezena." })).toBeVisible();
  await expect(page.locator("meta[name='robots'][content*='noindex']").first()).toBeAttached();
});

for (const width of [320, 390, 768, 1440]) {
  test(`players routes have no horizontal overflow at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    for (const path of ["/hraci", "/hraci/michal-podrouzek"]) {
      await page.goto(path);
      const silhouette = page.locator("[data-player-silhouette]").first();
      await expect(silhouette).toBeVisible();
      await expect(silhouette).toHaveAttribute("aria-hidden", "true");
      const frame = await silhouette.locator("..").boundingBox();
      expect(frame).not.toBeNull();
      expect(frame!.width / frame!.height).toBeCloseTo(4 / 5, 2);
      expect(frame!.width).toBeLessThanOrEqual(256);
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
        ),
      ).toBe(false);
    }
  });
}

test("keyboard navigation reaches player detail from its contextual list link on mobile", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/hraci");
  const link = page.getByRole("link", { name: "Profil hráče Michal Podroužek" });
  await expect(link).toBeVisible();
  await link.focus();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL("/hraci/michal-podrouzek");
  await expect(page.locator('header a[href="/hraci"]')).toHaveAttribute("aria-current", "page");
});

test("player list allows long uninterrupted names to wrap on mobile", async ({ page }) => {
  for (const width of [320, 390]) {
    await page.setViewportSize({ width, height: 844 });
    await page.goto("/hraci");

    const playersPage = page.locator("section").filter({
      has: page.getByRole("heading", { level: 1, name: "Hráči" }),
    });
    await expect(playersPage).toHaveCSS("overflow-wrap", "anywhere");
    const playerCard = page.locator("article").filter({
      has: page.getByRole("link", { name: "Profil hráče Michal Podroužek" }),
    });
    const longNameWraps = await playerCard.evaluate((card) => {
      const probe = card.cloneNode(true) as HTMLElement;
      const heading = probe.querySelector("h3");
      if (!heading) throw new Error("Player card has no name heading");

      heading.textContent = "M".repeat(160);
      probe.style.overflowWrap = getComputedStyle(card).overflowWrap;
      probe.style.position = "fixed";
      probe.style.left = "-10000px";
      probe.style.top = "0";
      probe.style.width = `${card.getBoundingClientRect().width}px`;
      probe.style.visibility = "hidden";
      document.body.append(probe);

      const probeHeading = probe.querySelector("h3");
      const wraps = probeHeading !== null && probeHeading.scrollWidth <= probeHeading.clientWidth;
      probe.remove();
      return wraps;
    });
    expect(longNameWraps).toBe(true);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
      ),
    ).toBe(false);
  }
});

test("player profile and team links meet the touch target minimum on mobile", async ({ page }) => {
  for (const width of [320, 390]) {
    await page.setViewportSize({ width, height: 844 });
    await page.goto("/hraci");
    const profileLink = page.getByRole("link", { name: "Profil hráče Michal Podroužek" });
    const profileBox = await profileLink.boundingBox();
    expect(profileBox?.height).toBeGreaterThanOrEqual(44);

    await page.goto("/hraci/michal-podrouzek");
    const teamLink = page.getByRole("link", { name: "SPARTA Sosnová A" });
    const teamBox = await teamLink.boundingBox();
    expect(teamBox?.height).toBeGreaterThanOrEqual(44);
  }
});
