import { expect, test } from "./canonical-diagnostics";

test("matches overview links to a scheduled detail and exposes only verified score", async ({
  page,
}) => {
  const response = await page.goto("/zapasy");
  expect(response?.status()).toBe(200);
  await expect(page.getByRole("heading", { level: 1, name: "Zápasy" })).toBeVisible();
  await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
  await expect(page.getByText("Naplánováno")).toBeVisible();
  await expect(page.locator("a[href='/zapasy/t024-e2e-postponed-upcoming']")).toBeVisible();
  await expect(page.locator("a[href='/zapasy/t024-e2e-cancelled-upcoming']")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Poslední výsledky" })).toBeVisible();
  await expect(page.getByLabel("Skóre 2:1")).toHaveCount(5);
  await expect(page.getByLabel("Skóre 2:1").first()).toBeVisible();
  await expect(page.locator("link[rel='canonical']")).toHaveAttribute(
    "href",
    "http://127.0.0.1:3000/zapasy",
  );
  await expect(page.locator("meta[name='robots']")).toHaveAttribute("content", "index, follow");
  const archiveLink = page.getByRole("link", { name: "Archiv zápasů", exact: true });
  await expect(archiveLink).toHaveAttribute("href", "/zapasy/archiv");
  expect((await archiveLink.boundingBox())?.height).toBeGreaterThanOrEqual(44);
  await expect(
    page.getByRole("navigation", { name: "Hlavní navigace" }).getByRole("link", {
      name: "Zápasy",
    }),
  ).toHaveAttribute("aria-current", "page");

  await archiveLink.click();
  await expect(page).toHaveURL("/zapasy/archiv");
  await expect(page.getByRole("heading", { level: 1, name: "Archiv zápasů" })).toBeVisible();
  await page.getByRole("link", { name: "Zápasy", exact: true }).first().click();
  await expect(page).toHaveURL("/zapasy");

  await page
    .getByRole("link", { name: /Detail zápasu/ })
    .first()
    .click();
  await expect(page).toHaveURL(/\/zapasy\/t024-e2e-scheduled$/);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.getByLabel(/^Skóre/)).toHaveCount(0);
  await page.getByRole("link", { name: "Zpět na zápasy" }).click();
  await expect(page).toHaveURL("/zapasy");
});

test("scheduled and played details have correct links, score, canonical and robots", async ({
  page,
}) => {
  let response = await page.goto("/zapasy/t024-e2e-scheduled");
  expect(response?.status()).toBe(200);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.getByRole("navigation", { name: "Drobečková navigace" })).toContainText(
    "DomůZápasy",
  );
  const kickoff = page.locator("time");
  const kickoffAt = await kickoff.getAttribute("datetime");
  expect(kickoffAt).not.toBeNull();
  await expect(kickoff).toHaveText(
    new Intl.DateTimeFormat("cs-CZ", {
      dateStyle: "long",
      timeStyle: "short",
      timeZone: "Europe/Prague",
    }).format(new Date(kickoffAt!)),
  );
  await expect(page.getByRole("link", { name: "SPARTA Sosnová A" })).toHaveAttribute(
    "href",
    "/tymy/a-tym",
  );
  await expect(page.getByRole("link", { name: "Zpět na zápasy" })).toHaveAttribute(
    "href",
    "/zapasy",
  );
  await expect(page.locator("link[rel='canonical']")).toHaveAttribute(
    "href",
    "http://127.0.0.1:3000/zapasy/t024-e2e-scheduled",
  );
  await expect(page.locator("meta[name='robots']")).toHaveAttribute("content", "index, follow");
  await expect(page.getByLabel(/^Skóre/)).toHaveCount(0);
  await expect(
    page.getByRole("navigation", { name: "Hlavní navigace" }).getByRole("link", {
      name: "Zápasy",
    }),
  ).toHaveAttribute("aria-current", "page");
  await page.setViewportSize({ width: 390, height: 844 });
  const detailLink = page.getByRole("link", { name: "Zpět na zápasy" });
  expect((await detailLink.boundingBox())?.height).toBeGreaterThanOrEqual(44);
  await detailLink.click();
  await expect(page).toHaveURL("/zapasy");

  response = await page.goto("/zapasy/t024-e2e-played");
  expect(response?.status()).toBe(200);
  await expect(page.getByLabel("Skóre 2:1")).toBeVisible();
  const halftimeRow = page.getByText("Poločas", { exact: true }).locator("..");
  await expect(halftimeRow.getByText("1:0", { exact: true })).toBeVisible();
});

test("unknown match has a real HTTP 404 response", async ({ page, request }) => {
  expect((await request.get("/zapasy/neexistujici-zapas")).status()).toBe(404);
  const response = await page.goto("/zapasy/neexistujici-zapas");
  expect(response?.status()).toBe(404);
  await expect(page.getByRole("heading", { name: "Zápas nebyl nalezen." })).toBeVisible();
  await expect(page.getByRole("link", { name: "Zpět na zápasy" })).toBeVisible();
  await expect(page.locator("meta[name='robots'][content*='noindex']").first()).toBeAttached();
});

test("archive uses bounded pagination, stable page URLs and safe metadata", async ({ page }) => {
  let response = await page.goto("/zapasy/archiv");
  expect(response?.status()).toBe(200);
  await expect(page.getByRole("heading", { level: 1, name: "Archiv zápasů" })).toBeVisible();
  await expect(page.getByRole("navigation", { name: "Drobečková navigace" })).toContainText(
    "DomůZápasyArchiv",
  );
  await expect(page.getByRole("article")).toHaveCount(20);
  const archiveDetailLink = page.getByRole("link", { name: /Detail zápasu/ }).first();
  expect((await archiveDetailLink.boundingBox())?.height).toBeGreaterThanOrEqual(44);
  await expect(page.locator("meta[name='robots']")).toHaveAttribute("content", "index, follow");
  await expect(page.locator("link[rel='canonical']")).toHaveAttribute(
    "href",
    "http://127.0.0.1:3000/zapasy/archiv",
  );
  await expect(page.getByRole("link", { name: "Další" })).toHaveAttribute(
    "href",
    "/zapasy/archiv?page=2",
  );
  for (const status of ["Odloženo", "Zrušeno", "Nedokončeno"]) {
    const nonPlayed = page.getByRole("article").filter({ hasText: status });
    await expect(nonPlayed.getByLabel(/^Skóre/)).toHaveCount(0);
  }
  const firstArchiveDetail = page.getByRole("link", { name: /Detail zápasu/ }).first();
  await expect(firstArchiveDetail).toHaveAttribute("href", "/zapasy/t024-e2e-played");
  await firstArchiveDetail.click();
  await expect(page).toHaveURL("/zapasy/t024-e2e-played");
  await page.goto("/zapasy/archiv");
  await page.getByRole("link", { name: "Další" }).click();
  await expect(page).toHaveURL("/zapasy/archiv?page=2");
  await expect(page.getByRole("article")).toHaveCount(2);
  const pageTwoCanonical = page.locator(
    "link[rel='canonical'][href='http://127.0.0.1:3000/zapasy/archiv?page=2']",
  );
  await expect(pageTwoCanonical).toHaveCount(1);
  await expect(page.locator("link[rel='canonical']")).toHaveCount(1);
  await expect(page.getByRole("link", { name: "Předchozí" })).toHaveAttribute(
    "href",
    "/zapasy/archiv",
  );
  await expect(page.locator("meta[name='robots']")).toHaveAttribute("content", "noindex, follow");

  response = await page.goto("/zapasy/archiv?page=1");
  expect(response?.status()).toBe(200);
  await expect(page.locator("link[rel='canonical']")).toHaveAttribute(
    "href",
    "http://127.0.0.1:3000/zapasy/archiv",
  );
  response = await page.goto("/zapasy/archiv?page=999");
  expect(response?.status()).toBe(200);
  await expect(page.getByText("Tato strana archivu není dostupná")).toBeVisible();
  await expect(page.locator("meta[name='robots']")).toHaveAttribute("content", "noindex, follow");
});

test("sitemap contains the public listing only when fixtures exist", async ({ request }) => {
  const response = await request.get("/sitemap.xml");
  expect(response.status()).toBe(200);
  const sitemap = await response.text();
  expect(sitemap).toContain("<loc>http://127.0.0.1:3000/zapasy</loc>");
  expect(sitemap).not.toContain("/zapasy/archiv");
  expect(sitemap).not.toContain("/zapasy/t024-e2e-");
});

for (const width of [320, 390, 768, 1440]) {
  test("match routes have no horizontal overflow at " + width + "px", async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/zapasy");
    if (width < 1024) {
      await expect(page.getByRole("button", { name: "Otevřít hlavní navigaci" })).toBeVisible();
    } else {
      await expect(page.getByRole("button", { name: "Otevřít hlavní navigaci" })).toBeHidden();
    }
    for (const path of ["/zapasy", "/zapasy/t024-e2e-scheduled", "/zapasy/archiv?page=2"]) {
      await page.goto(path);
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
        ),
      ).toBe(false);
    }
  });
}

test("primary navigation and archive pagination are keyboard accessible", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/zapasy");
  const menu = page.getByRole("button", { name: "Otevřít hlavní navigaci" });
  await menu.focus();
  await page.keyboard.press("Enter");
  const navigation = page.getByRole("navigation", { name: "Hlavní navigace" });
  await expect(navigation.getByRole("link", { name: "Domů" })).toBeFocused();
  for (const name of ["Klub", "Týmy", "Hráči", "Zápasy"]) {
    await page.keyboard.press("Tab");
    await expect(navigation.getByRole("link", { name, exact: true })).toBeFocused();
  }
  const matchesLink = navigation.getByRole("link", { name: "Zápasy" });
  await expect(matchesLink).toBeFocused();
  await expect(matchesLink).toHaveCSS("outline-style", "solid");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL("/zapasy");

  await page.goto("/zapasy/archiv");
  const next = page.getByRole("link", { name: "Další" });
  await next.focus();
  await expect(next).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL("/zapasy/archiv?page=2");
});
