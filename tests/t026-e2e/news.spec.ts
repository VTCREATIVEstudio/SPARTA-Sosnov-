import { expect, test } from "@playwright/test";

test("news list paginates and keeps a 320 px viewport usable", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  const response = await page.goto("/novinky");
  expect(response?.status()).toBe(200);
  await expect(page.getByRole("heading", { level: 1, name: "Novinky" })).toBeVisible();
  await expect(page.locator("main article")).toHaveCount(12);
  await expect(page.locator("link[rel='canonical']")).toHaveAttribute(
    "href",
    "http://127.0.0.1:3000/novinky",
  );
  await expect(page.locator("meta[name='robots']")).toHaveAttribute("content", /index/);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= document.documentElement.clientWidth,
    ),
  ).toBe(true);
  await page.getByRole("link", { name: "Další" }).click();
  await expect(page).toHaveURL("http://127.0.0.1:3000/novinky?page=2");
  await expect(page.locator("main article")).toHaveCount(2);
  await expect(page.locator("link[rel='canonical']")).toHaveAttribute(
    "href",
    "http://127.0.0.1:3000/novinky?page=2",
  );
  await expect(page.locator("meta[name='robots']")).toHaveAttribute("content", /noindex/);
});

test("published detail is semantic, escaped and links to public relations", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  const response = await page.goto("/novinky/overena-zprava-1");
  expect(response?.status()).toBe(200);
  await expect(page.getByRole("heading", { level: 1, name: "Ověřená zpráva 1" })).toBeVisible();
  await expect(page.locator("main article").getByText("<script>alert(1)</script>")).toBeVisible();
  await expect(page.locator("main article script")).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Tým: SPARTA Sosnová A" })).toHaveAttribute(
    "href",
    "/tymy/a-tym",
  );
  await expect(page.getByRole("link", { name: "Zápas: SPARTA Sosnová – Soupeř" })).toHaveAttribute(
    "href",
    "/zapasy/testovaci-zapas",
  );
  await expect(page.locator("link[rel='canonical']")).toHaveAttribute(
    "href",
    "http://127.0.0.1:3000/novinky/overena-zprava-1",
  );
  expect(await page.locator("script[type='application/ld+json']").textContent()).toContain(
    '"@type":"NewsArticle"',
  );
});

test("invalid body and absent article never expose a public detail", async ({ request }) => {
  const invalid = await request.get("/novinky/overena-zprava-14");
  expect(invalid.status()).toBe(200);
  expect(await invalid.text()).toContain("Článek je dočasně nedostupný");
  expect(await invalid.text()).toContain("noindex");
  expect((await request.get("/novinky/nezverejneny-clanek")).status()).toBe(404);
  expect((await request.get("/novinky?page=0")).status()).toBe(404);
});

test("sitemap includes only articles with a valid public body", async ({ request }) => {
  const sitemap = await (await request.get("/sitemap.xml")).text();
  expect(sitemap).toContain("/novinky/overena-zprava-1");
  expect(sitemap).not.toContain("/novinky/overena-zprava-14");
});
