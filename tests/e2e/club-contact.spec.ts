import { expect, test } from "@playwright/test";

test("club and contact expose verified content, navigation and canonical URLs", async ({
  page,
  request,
}) => {
  for (const [route, title] of [
    ["klub", "O klubu"],
    ["kontakt", "Kontakt"],
  ]) {
    const response = await page.goto(`/${route}`);
    expect(response?.status()).toBe(200);
    await expect(page.getByRole("heading", { level: 1, name: title })).toBeVisible();
    await expect(page.getByRole("navigation", { name: "Drobečková navigace" })).toContainText(
      title,
    );
    await expect(
      page.getByRole("navigation", { name: "Hlavní navigace" }).locator("a[aria-current='page']"),
    ).toHaveAttribute("href", `/${route}`);
    await expect(page.locator("link[rel='canonical']")).toHaveAttribute(
      "href",
      `http://127.0.0.1:3000/${route}`,
    );
    await expect(page.locator("meta[name='robots']")).toHaveAttribute("content", "index, follow");
    await expect(page.locator("meta[property='og:url']")).toHaveAttribute(
      "content",
      `http://127.0.0.1:3000/${route}`,
    );
    await expect(page.locator("link[rel='preload'][as='image']")).toHaveCount(0);
  }
  const contactCards = page.locator('main [class*="contactCard"]');
  if ((await contactCards.count()) === 0) {
    await expect(page.getByText("Kontaktní údaje zatím nejsou zveřejněny")).toBeVisible();
    await expect(page.locator("form, main a[href^='tel:'], main a[href^='mailto:']")).toHaveCount(
      0,
    );
  } else {
    await expect(contactCards.first()).toBeVisible();
    await expect(
      page.locator('main [class*="contactCard"] address, main [class*="contactCard"] a'),
    ).not.toHaveCount(0);
  }
  await page.getByRole("main").getByRole("link", { name: "O klubu", exact: true }).click();
  await expect(page).toHaveURL("/klub");
  await expect(page.getByText("Založeno 1965", { exact: true })).toBeVisible();
  await expect(page.getByText("Další informace zatím nejsou zveřejněny")).toBeVisible();
  const sitemap = await (await request.get("/sitemap.xml")).text();
  expect(sitemap).toContain("<loc>http://127.0.0.1:3000/klub</loc>");
  expect(sitemap).toContain("<loc>http://127.0.0.1:3000/kontakt</loc>");
  expect(sitemap).not.toContain("/klub/kontakt");
});

test("legacy contact permanently redirects while unsupported club pages remain 404", async ({
  request,
}) => {
  const redirect = await request.get("/klub/kontakt?from=club", { maxRedirects: 0 });
  expect(redirect.status()).toBe(308);
  expect(redirect.headers().location).toBe("/kontakt?from=club");
  for (const path of ["/klub/historie", "/klub/vedeni", "/klub/nezname"])
    expect((await request.get(path)).status()).toBe(404);
});

for (const width of [320, 390, 768, 1440]) {
  test(`club and contact are responsive at ${width}px with working internal links`, async ({
    page,
    request,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    for (const path of ["/klub", "/kontakt"]) {
      await page.goto(path);
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
        ),
      ).toBe(false);
      const links = await page
        .locator("a[href^='/']")
        .evaluateAll((items) => [...new Set(items.map((item) => item.getAttribute("href")!))]);
      for (const link of links)
        expect((await request.get(link.split("#")[0] || "/")).status()).toBe(200);
    }
  });
}

test("keyboard navigation reaches contact on mobile and respects reduced motion", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/klub");
  await page.waitForLoadState("networkidle");
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "Přeskočit na hlavní obsah" })).toBeFocused();
  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  const toggle = page.getByRole("button", { name: /hlavní navigaci/ });
  await expect(toggle).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(toggle).toHaveAttribute("aria-expanded", "true");
  const navigation = page.getByRole("navigation", { name: "Hlavní navigace" });
  await expect(navigation.getByRole("link", { name: "Domů" })).toBeFocused();
  const contactLink = navigation.getByRole("link", { name: "Kontakt", exact: true });
  const navigationLinkCount = await navigation.getByRole("link").count();
  for (let step = 0; step < navigationLinkCount; step++) {
    if (await contactLink.evaluate((link) => link === document.activeElement)) break;
    await page.keyboard.press("Tab");
  }
  await expect(contactLink).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL("/kontakt");
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  expect(await page.evaluate(() => getComputedStyle(document.documentElement).scrollBehavior)).toBe(
    "auto",
  );
});
