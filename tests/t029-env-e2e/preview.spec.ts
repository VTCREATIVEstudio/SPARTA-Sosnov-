import { expect, test } from "@playwright/test";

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
