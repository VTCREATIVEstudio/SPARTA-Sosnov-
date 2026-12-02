import { expect, test } from "@playwright/test";

test("teams list and valid detail expose current verified data and canonical URLs", async ({
  page,
  request,
}) => {
  const listResponse = await page.goto("/tymy");
  expect(listResponse?.status()).toBe(200);
  await expect(page.getByRole("heading", { level: 1, name: "Týmy" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "SPARTA Sosnová A" })).toBeVisible();
  await expect(page.getByText("Sezona 2026/27")).toBeVisible();
  await expect(page.locator("link[rel='canonical']")).toHaveAttribute(
    "href",
    "http://127.0.0.1:3000/tymy",
  );
  await expect(
    page.getByRole("navigation", { name: "Hlavní navigace" }).locator("a[aria-current='page']"),
  ).toHaveAttribute("href", "/tymy");

  await page.getByRole("link", { name: "Detail týmu SPARTA Sosnová A" }).click();
  await expect(page).toHaveURL("/tymy/a-tym");
  await expect(page.getByRole("heading", { level: 1, name: "SPARTA Sosnová A" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Soutěž" })).toBeVisible();
  await expect(
    page.getByRole("link", {
      name: "Oficiální stránka soutěže MACRON 8. liga — Českolipská 2026/27",
    }),
  ).toBeVisible();
  const leadership = page.getByRole("region", { name: "Vedení a realizační tým" });
  await expect(leadership.getByText("Pavel Košík")).toBeVisible();
  await expect(leadership.getByText("Předseda", { exact: true })).toBeVisible();
  await expect(leadership.getByText("Otomar Němeček")).toBeVisible();
  await expect(leadership.getByText("Čestný prezident", { exact: true })).toBeVisible();
  await expect(leadership.getByText("Daniel Kýček")).toBeVisible();
  await expect(leadership.getByText("Otakar Němeček", { exact: true })).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "Aktuální soupiska" })).toBeVisible();
  await expect(page.getByText("Michal Podroužek")).toBeVisible();
  await expect(page.getByText("Kapitán")).toBeVisible();
  await expect(page.locator("link[rel='canonical']")).toHaveAttribute(
    "href",
    "http://127.0.0.1:3000/tymy/a-tym",
  );
  await expect(page.locator("meta[name='robots']")).toHaveAttribute("content", "index, follow");
  await expect(
    page.getByRole("navigation", { name: "Hlavní navigace" }).locator("a[aria-current='page']"),
  ).toHaveAttribute("href", "/tymy");

  const sitemap = await (await request.get("/sitemap.xml")).text();
  expect(sitemap).toContain("<loc>http://127.0.0.1:3000/tymy</loc>");
  expect(sitemap).toContain("<loc>http://127.0.0.1:3000/tymy/a-tym</loc>");
});

test("unknown or invalid team slugs return the public 404", async ({ page, request }) => {
  for (const path of ["/tymy/neexistujici-tym", "/tymy/NEPLATNY-SLUG"]) {
    expect((await request.get(path)).status()).toBe(404);
  }
  const response = await page.goto("/tymy/neexistujici-tym");
  expect(response?.status()).toBe(404);
  await expect(page.getByRole("heading", { name: "Stránka nebyla nalezena." })).toBeVisible();
  await expect(page.locator("meta[name='robots'][content*='noindex']").first()).toBeAttached();
});

for (const width of [320, 390, 768, 1440]) {
  test(`teams routes have no horizontal overflow at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    for (const path of ["/tymy", "/tymy/a-tym"]) {
      await page.goto(path);
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
        ),
      ).toBe(false);
    }
  });
}

test("keyboard navigation reaches teams and the team detail on mobile", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/klub");
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "Přeskočit na hlavní obsah" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("main")).toBeFocused();

  const toggle = page.getByRole("button", { name: "Otevřít hlavní navigaci" });
  await toggle.click();
  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  const teamsNavigationLink = page
    .getByRole("navigation", { name: "Hlavní navigace" })
    .getByRole("link", { name: "Týmy" });
  await expect(teamsNavigationLink).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL("/tymy");

  const detailLink = page.getByRole("link", { name: "Detail týmu SPARTA Sosnová A" });
  await detailLink.focus();
  await expect(detailLink).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL("/tymy/a-tym");
});
