import { expect, test } from "@playwright/test";

test("empty news hub is accessible on mobile and stays out of the index", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  const response = await page.goto("/novinky");
  expect(response?.status()).toBe(200);
  await expect(page.getByRole("heading", { level: 1, name: "Novinky" })).toBeVisible();
  await expect(page.getByText("Zatím bez novinek")).toBeVisible();
  await expect(page.locator("link[rel='canonical']")).toHaveAttribute(
    "href",
    "http://127.0.0.1:3000/novinky",
  );
  await expect(page.locator("meta[name='robots']")).toHaveAttribute("content", /noindex/);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= document.documentElement.clientWidth,
    ),
  ).toBe(true);
});

test("unknown or invalid news URLs return 404 without article content", async ({ request }) => {
  expect((await request.get("/novinky/nezverejneny-clanek")).status()).toBe(404);
  expect((await request.get("/novinky?page=0")).status()).toBe(404);
});
