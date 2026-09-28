import { expect, test } from "@playwright/test";

test("standings and statistics show only published authoritative data and canonical URLs", async ({
  page,
  request,
}) => {
  const standingsResponse = await page.goto("/tabulka");
  expect(standingsResponse?.status()).toBe(200);
  await expect(page.getByRole("heading", { level: 1, name: "Tabulka" })).toBeVisible();
  await expect(
    page
      .getByRole("alert", { name: "Tabulka je dočasně nedostupná" })
      .or(page.getByText(/Pro aktuální soutěžní sezonu zatím nejsou dostupné/))
      .or(page.getByRole("table")),
  ).toBeVisible();
  await expect(page.locator("link[rel='canonical']")).toHaveCount(1);
  await expect(page.locator("link[rel='canonical']")).toHaveAttribute(
    "href",
    "http://127.0.0.1:3000/tabulka",
  );
  await expect(
    page
      .getByRole("navigation", { name: "Hlavní navigace" })
      .getByRole("link", { name: "Tabulka" }),
  ).toHaveAttribute("aria-current", "page");

  const statisticsResponse = await page.goto("/statistiky");
  expect(statisticsResponse?.status()).toBe(200);
  await expect(page.getByRole("heading", { level: 1, name: "Statistiky" })).toBeVisible();
  await expect(
    page
      .getByRole("alert", { name: "Statistiky jsou dočasně nedostupné" })
      .or(page.getByText(/nemá schválený veřejný zdroj/)),
  ).toBeVisible();
  await expect(page.locator("body")).not.toContainText("NEXT_PUBLIC_SUPABASE");
  await expect(page.locator("link[rel='canonical']")).toHaveCount(1);
  await expect(page.locator("link[rel='canonical']")).toHaveAttribute(
    "href",
    "http://127.0.0.1:3000/statistiky",
  );
  await expect(page.locator("meta[name='robots']")).toHaveAttribute("content", "noindex, follow");

  const sitemap = await (await request.get("/sitemap.xml")).text();
  expect(sitemap).not.toContain("<loc>http://127.0.0.1:3000/statistiky</loc>");
});

for (const width of [320, 390, 768, 1440]) {
  test(`standings and statistics have no page-level overflow at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    for (const path of ["/tabulka", "/statistiky"]) {
      await page.goto(path);
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
        ),
      ).toBe(false);
    }
  });
}

test("standings table scroll area receives keyboard focus on narrow screens", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto("/tabulka");
  const scrollRegion = page.getByRole("region", { name: /Tabulka soutěže/ });
  if (await scrollRegion.count()) {
    await scrollRegion.focus();
    await expect(scrollRegion).toBeFocused();
  }
});
