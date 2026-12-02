import { expect, test } from "@playwright/test";

const primaryPublicRoutes = [
  { path: "/", unavailable: "Data webu jsou dočasně nedostupná" },
  { path: "/klub", unavailable: "Data webu jsou dočasně nedostupná" },
  { path: "/kontakt", unavailable: "Data webu jsou dočasně nedostupná" },
  { path: "/tymy", unavailable: "Týmy jsou dočasně nedostupné" },
  { path: "/tymy/a-tym", unavailable: "Tým je dočasně nedostupný" },
  { path: "/hraci", unavailable: "Hráči jsou dočasně nedostupní" },
  { path: "/hraci/michal-podrouzek", unavailable: "Hráč je dočasně nedostupný" },
  { path: "/zapasy", unavailable: "Zápasová data jsou dočasně nedostupná" },
  { path: "/zapasy/archiv", unavailable: "Archiv je dočasně nedostupný" },
  { path: "/tabulka", unavailable: "Tabulka je dočasně nedostupná" },
  { path: "/statistiky", unavailable: "Statistiky jsou dočasně nedostupné" },
  { path: "/novinky", unavailable: "Novinky jsou dočasně nedostupné" },
  { path: "/novinky/demo", unavailable: "Článek je dočasně nedostupný" },
  { path: "/galerie", unavailable: "Galerie jsou dočasně nedostupné" },
  { path: "/galerie/demo", unavailable: "Galerie je dočasně nedostupná" },
  { path: "/partneri", unavailable: "Partneři jsou dočasně nedostupní" },
] as const;

const primaryNavigation = ["/", "/klub", "/tymy", "/zapasy", "/partneri", "/hraci", "/kontakt"];

test("built Preview uses its own canonical origin and blocks indexing", async ({
  page,
  request,
}) => {
  const response = await page.goto("/");
  expect(response?.status()).toBe(200);
  expect(response?.headers()["x-robots-tag"]).toBe("noindex, nofollow");
  await expect(page.locator("link[rel='canonical']")).toHaveAttribute(
    "href",
    "https://sparta-preview-test.vercel.app",
  );
  await expect(page.getByText("Data webu jsou dočasně nedostupná")).toBeVisible();

  const robots = await request.get("/robots.txt");
  expect(robots.status()).toBe(200);
  expect(await robots.text()).toContain("Disallow: /");
  expect(await robots.text()).not.toContain("Sitemap:");

  const sitemap = await request.get("/sitemap.xml");
  expect(sitemap.status()).toBe(200);
  expect(sitemap.headers()["x-robots-tag"]).toBe("noindex, nofollow");
  expect(await sitemap.text()).not.toContain("<loc>");
  expect(await sitemap.text()).not.toContain("production.example");

  const redirect = await request.get("/klub/kontakt", { maxRedirects: 0 });
  expect(redirect.status()).toBe(308);
  expect(redirect.headers().location).toBe("/kontakt");
});

test("Preview fallback keeps navigation usable at mobile and desktop widths", async ({ page }) => {
  for (const width of [320, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
    ).toBe(true);
  }

  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "Přeskočit na hlavní obsah" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.locator("#main-content")).toBeFocused();
});

for (const viewport of [
  { name: "small mobile", width: 320 },
  { name: "mobile", width: 390 },
  { name: "tablet", width: 768 },
  { name: "desktop", width: 1440 },
]) {
  test(`all public routes expose safe fallback content at ${viewport.name} width`, async ({
    page,
  }, testInfo) => {
    await page.setViewportSize({ width: viewport.width, height: 900 });

    for (const [index, route] of primaryPublicRoutes.entries()) {
      const response = await page.goto(route.path);

      expect(response?.status(), `${route.path} should remain available`).toBe(200);
      await expect(page.getByRole("banner")).toBeVisible();
      const main = page.getByRole("main");
      await expect(main.getByRole("heading", { level: 1 })).toBeVisible();
      await expect(page.getByRole("contentinfo")).toBeVisible();
      await expect(main.getByText(route.unavailable, { exact: true }).first()).toBeVisible();
      await expect(page.locator("body")).not.toContainText(
        /NEXT_PUBLIC_SUPABASE|SUPABASE_SECRET_KEY|DATA_ACCESS_FAILED|service_role/i,
      );

      if (route.path === "/" || route.path === "/zapasy") {
        const screenshotName = route.path === "/" ? "home" : "matches";
        await page.screenshot({
          fullPage: true,
          path: testInfo.outputPath(`preview-${viewport.width}-${screenshotName}.png`),
        });
      }

      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= document.documentElement.clientWidth,
        ),
        `${route.path} should not overflow at ${viewport.width}px`,
      ).toBe(true);

      if (index === 0) {
        const nav = page.locator('nav[aria-label="Hlavní navigace"]');
        const navigationLinks = nav.locator("a");
        const hrefs = await navigationLinks.evaluateAll((links) =>
          links.map((link) => link.getAttribute("href")),
        );
        expect(new Set(hrefs)).toEqual(new Set(primaryNavigation));

        const toggle = page.getByRole("button", { name: "Otevřít hlavní navigaci" });
        if (viewport.width < 1024) {
          await expect(toggle).toBeVisible();
          await expect(nav).toBeHidden();
          await toggle.click();
          await expect(nav).toBeVisible();
          await expect(nav.getByRole("link")).toHaveCount(primaryNavigation.length);
        } else {
          await expect(toggle).toBeHidden();
          await expect(nav).toBeVisible();
        }
      }
    }
  });
}

test("admin route stays unavailable and unindexed when auth cannot be verified", async ({
  page,
  request,
}) => {
  expect((await request.get("/admin")).status()).toBe(200);
  const response = await page.goto("/admin");
  expect(response?.status()).toBe(200);
  await expect(
    page.getByRole("heading", { name: "Administrace je dočasně nedostupná" }),
  ).toBeVisible();
  await expect(
    page.getByRole("alert").filter({
      hasText: "Přístupová oprávnění se nepodařilo bezpečně ověřit",
    }),
  ).toBeVisible();
  await expect(page.locator("main a[href^='/admin/']")).toHaveCount(0);
  await expect(page.locator("meta[name='robots']")).toHaveAttribute("content", /noindex/);
  expect(await (await request.get("/robots.txt")).text()).toContain("Disallow: /");
});
