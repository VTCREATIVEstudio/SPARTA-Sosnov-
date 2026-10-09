import { expect, test } from "@playwright/test";

test("public partners use active DB tiers, approved links and accessible mobile layout", async ({
  page,
  request,
}) => {
  await page.setViewportSize({ width: 320, height: 800 });
  const response = await page.goto("/partneri");
  expect(response?.status()).toBe(200);
  await expect(page.getByRole("heading", { level: 1, name: "Partneři" })).toBeVisible();
  await expect(page.getByRole("heading", { level: 2, name: "Hlavní partner" })).toBeVisible();
  await expect(page.getByRole("heading", { level: 2, name: "Oficiální partner" })).toBeVisible();
  const cards = page.locator("main section ul li");
  await expect(cards).toHaveCount(3);
  await expect(cards.nth(0)).toContainText("Avej VENDING s.r.o.");
  await expect(cards.nth(1)).toContainText("Obec Sosnová");
  await expect(cards.nth(2)).toContainText("VT CREATIVE studio");
  await expect(page.getByText("Neaktivní partner")).toHaveCount(0);
  await expect(page.getByRole("link", { name: /Avej VENDING/ })).toHaveAttribute(
    "href",
    "https://www.avejvending.cz/",
  );
  await expect(page.getByRole("link", { name: /Obec Sosnová/ })).toHaveAttribute(
    "rel",
    "noopener noreferrer",
  );
  await expect(page.getByRole("link", { name: /VT CREATIVE/ })).toHaveCount(0);
  await expect(page.locator("main img")).toHaveCount(3);
  await expect(page.locator("link[rel='canonical']")).toHaveAttribute(
    "href",
    "http://127.0.0.1:3000/partneri",
  );
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= document.documentElement.clientWidth,
    ),
  ).toBe(true);
  await page.getByRole("link", { name: /Avej VENDING/ }).focus();
  await expect(page.getByRole("link", { name: /Avej VENDING/ })).toBeFocused();
  await page.setViewportSize({ width: 1440, height: 900 });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= document.documentElement.clientWidth,
    ),
  ).toBe(true);
  await expect(cards).toHaveCount(3);
  const sitemap = await (await request.get("/sitemap.xml")).text();
  expect(sitemap).toContain("/partneri");
});
