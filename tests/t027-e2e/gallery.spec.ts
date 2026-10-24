import { expect, test } from "@playwright/test";

test("gallery list paginates accessibly at a 320 px viewport", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  const response = await page.goto("/galerie");
  expect(response?.status()).toBe(200);
  await expect(page.getByRole("heading", { level: 1, name: "Galerie" })).toBeVisible();
  await expect(
    page.getByRole("list", { name: "Seznam veřejných galerií" }).getByRole("listitem"),
  ).toHaveCount(12);
  await expect(
    page.getByRole("link", { name: "Otevřít galerii: Fotbalové album 1", exact: true }),
  ).toBeVisible();
  await expect(page.locator("link[rel='canonical']")).toHaveAttribute(
    "href",
    "http://127.0.0.1:3000/galerie",
  );
  await expect(page.locator("meta[name='robots']")).toHaveAttribute("content", /index/);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= document.documentElement.clientWidth,
    ),
  ).toBe(true);
  await page.getByRole("link", { name: "Otevřít galerii: Fotbalové album 1", exact: true }).focus();
  await expect(
    page.getByRole("link", { name: "Otevřít galerii: Fotbalové album 1", exact: true }),
  ).toBeFocused();
  await page.getByRole("link", { name: "Další" }).click();
  await expect(page).toHaveURL("http://127.0.0.1:3000/galerie?page=2");
  await expect(
    page.getByRole("list", { name: "Seznam veřejných galerií" }).getByRole("listitem"),
  ).toHaveCount(1);
  await expect(page.locator("meta[name='robots']")).toHaveAttribute("content", /noindex/);
});

test("gallery detail renders only public photos with canonical and ImageGallery metadata", async ({
  page,
}) => {
  const response = await page.goto("/galerie/fotbalove-album-1");
  expect(response?.status()).toBe(200);
  await expect(page.getByRole("heading", { level: 1, name: "Fotbalové album 1" })).toBeVisible();
  const navigation = page.getByRole("navigation", { name: "Hlavní navigace" });
  await expect(navigation.locator('a[aria-current="page"]')).toHaveCount(1);
  await expect(navigation.getByRole("link", { name: "Galerie", exact: true })).toHaveAttribute(
    "aria-current",
    "page",
  );
  const images = page.locator("main figure img");
  await expect(images).toHaveCount(2);
  await expect(images.nth(0)).toHaveAttribute("alt", "Zákrok u branky");
  await expect(images.nth(1)).toHaveAttribute("alt", "Fotografie z utkání");
  expect(
    await images.evaluateAll((items) =>
      items.every((item) => item.getAttribute("src")?.includes("club-public")),
    ),
  ).toBe(true);
  await expect(page.locator("link[rel='canonical']")).toHaveAttribute(
    "href",
    "http://127.0.0.1:3000/galerie/fotbalove-album-1",
  );
  expect(await page.locator("script[type='application/ld+json']").textContent()).toContain(
    '"@type":"ImageGallery"',
  );
});

test("published empty gallery stays available without indexing; hidden slug is 404", async ({
  page,
  request,
}) => {
  await page.goto("/galerie/prazdne-album");
  await expect(page.getByText("Fotografie zatím nejsou k dispozici")).toBeVisible();
  await expect(page.locator("meta[name='robots']")).toHaveAttribute("content", /noindex/);
  await expect(page.locator("link[rel='canonical']")).toHaveCount(0);
  expect((await request.get("/galerie/nepublikovana-galerie")).status()).toBe(404);
});

test("sitemap includes only galleries with an anonymously available photograph", async ({
  request,
}) => {
  const sitemap = await (await request.get("/sitemap.xml")).text();
  expect(sitemap).toContain("/galerie/fotbalove-album-1");
  expect(sitemap).not.toContain("/galerie/prazdne-album");
});
