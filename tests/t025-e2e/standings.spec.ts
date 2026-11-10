import { expect, test } from "@playwright/test";

test("published standings render stored public rows in database position order", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 800 });
  const response = await page.goto("/tabulka?soutez=t025-fixture-league");
  expect(response?.status()).toBe(200);

  await expect(page.getByRole("heading", { level: 1, name: "Tabulka" })).toBeVisible();
  await expect(page.getByRole("heading", { level: 2, name: "Okresní přebor" })).toBeVisible();
  const table = page.getByRole("table", { name: "Okresní přebor, sezona 2026/27" });
  await expect(table).toBeVisible();
  await expect(table.getByRole("row")).toHaveCount(4);
  await expect(table.locator("tbody tr")).toHaveText([
    "1Soupeř na prvním místě1081131:12+1924",
    "2SPARTA Sosnová ASPARTA1081128:17+1130",
    "3Soupeř na třetím místě1081119:16+321",
  ]);

  const clubRow = table.locator("tbody tr").nth(1);
  await expect(clubRow.getByRole("rowheader")).toContainText("SPARTA Sosnová A");
  await expect
    .poll(() => clubRow.getByRole("rowheader").evaluate((cell) => getComputedStyle(cell).textAlign))
    .toBe("left");
  await expect(clubRow.getByRole("cell").nth(0)).toHaveText("2");
  await expect(clubRow.getByRole("cell").nth(5)).toHaveText("28:17");
  await expect(clubRow.getByRole("cell").nth(6)).toHaveText("+11");
  await expect(clubRow.getByRole("cell").nth(7)).toHaveText("30");
  await expect(clubRow.getByText("SPARTA", { exact: true })).toBeVisible();
  await expect(table.getByRole("row", { name: /Soukromý tým/ })).toHaveCount(0);

  const scrollRegion = page.getByRole("region", { name: "Tabulka soutěže Okresní přebor" });
  await expect(scrollRegion).toBeVisible();
  expect(await scrollRegion.evaluate((region) => region.scrollWidth > region.clientWidth)).toBe(
    true,
  );
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= document.documentElement.clientWidth,
    ),
  ).toBe(true);

  let reachedByTab = false;
  for (let index = 0; index < 30; index += 1) {
    await page.keyboard.press("Tab");
    if (await scrollRegion.evaluate((region) => region === document.activeElement)) {
      reachedByTab = true;
      break;
    }
  }
  expect(reachedByTab).toBe(true);
  await expect(scrollRegion).toBeFocused();

  await expect(page.locator("link[rel='canonical']")).toHaveCount(1);
  await expect(page.locator("link[rel='canonical']")).toHaveAttribute(
    "href",
    "http://127.0.0.1:3000/tabulka?soutez=t025-fixture-league",
  );
  await expect(page.locator("meta[name='robots']")).toHaveAttribute("content", "noindex, follow");
});

test("an empty default competition keeps the other populated competition available", async ({
  page,
}) => {
  const response = await page.goto("/tabulka");
  expect(response?.status()).toBe(200);
  await expect(page.getByText("Tabulka zatím není zveřejněna")).toBeVisible();
  const switcher = page.getByRole("navigation", { name: "Další aktuální soutěže" });
  const populatedCompetition = switcher.getByRole("link", { name: "Okresní přebor" });
  await expect(populatedCompetition).toHaveAttribute("href", "/tabulka?soutez=t025-fixture-league");
  await expect(page.getByRole("table")).toHaveCount(0);
  await expect(page.getByRole("alert", { name: "Tabulka je dočasně nedostupná" })).toHaveCount(0);
  await populatedCompetition.click();
  await expect(page.getByRole("table", { name: "Okresní přebor, sezona 2026/27" })).toBeVisible();
});

for (const [name, query] of [
  ["malformed", "?soutez=Bad%20slug!"],
  ["repeated", "?soutez=t025-empty-league&soutez=t025-fixture-league"],
  ["unknown", "?soutez=unknown-league"],
]) {
  test(
    name + " competition filters are unindexed and do not fall back to a table",
    async ({ page }) => {
      const response = await page.goto("/tabulka" + query);
      expect(response?.status()).toBe(200);
      await expect(page.getByText("Zvolená soutěž není dostupná")).toBeVisible();
      await expect(page.getByRole("table")).toHaveCount(0);
      await expect(page.locator("link[rel='canonical']")).toHaveCount(1);
      await expect(page.locator("link[rel='canonical']")).toHaveAttribute(
        "href",
        "http://127.0.0.1:3000/tabulka",
      );
      await expect(page.locator("meta[name='robots']")).toHaveAttribute(
        "content",
        "noindex, follow",
      );
    },
  );
}
