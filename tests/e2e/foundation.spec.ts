import { expect, test } from "@playwright/test";

test("renders the public design foundation with semantic shell", async ({ page }) => {
  await page.goto("/foundation");

  await expect(
    page.getByRole("heading", { level: 1, name: "Veřejný UI základ SPARTA Sosnová" }),
  ).toBeVisible();
  await expect(page.getByText("Foundation ready", { exact: true })).toBeVisible();
  await expect(page.getByRole("banner")).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("data-scroll-behavior", "smooth");
  await expect(page.getByRole("main")).toBeVisible();
  await expect(page.getByRole("contentinfo")).toBeVisible();
  await expect(page.getByRole("navigation", { name: "Hlavní navigace" })).toBeVisible();
  await expect(page.getByRole("navigation", { name: "Drobečková navigace" })).toBeVisible();
  await expect(
    page.getByRole("region", { name: "Ukázková responzivní tabulka A-týmu" }),
  ).toBeVisible();
  await expect(page.getByRole("link", { name: "Domů" })).not.toHaveAttribute("aria-current");
});

test("moves keyboard focus through the skip link", async ({ page }) => {
  await page.goto("/foundation");

  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "Přeskočit na hlavní obsah" })).toBeFocused();

  await page.keyboard.press("Enter");
  await expect(page.getByRole("main")).toBeFocused();
});

test("opens and closes the mobile navigation without horizontal overflow", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/foundation");

  const toggle = page.getByRole("button", { name: "Otevřít hlavní navigaci" });
  await expect(toggle).toBeVisible();
  await expect(toggle).toHaveAttribute("aria-expanded", "false");

  await toggle.click();
  await expect(page.getByRole("button", { name: "Zavřít hlavní navigaci" })).toHaveAttribute(
    "aria-expanded",
    "true",
  );
  await expect(page.getByRole("link", { name: "Domů" })).toBeFocused();

  await page.keyboard.press("Escape");
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  await expect(toggle).toBeFocused();

  const hasHorizontalOverflow = await page.evaluate(
    () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
  );
  expect(hasHorizontalOverflow).toBe(false);
});

for (const width of [320, 390, 768, 1440]) {
  test(`has no page-level horizontal overflow at ${width} px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/foundation");

    const hasHorizontalOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    );
    expect(hasHorizontalOverflow).toBe(false);
  });
}

test("respects the reduced-motion preference", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/foundation");

  const scrollBehavior = await page.evaluate(
    () => getComputedStyle(document.documentElement).scrollBehavior,
  );
  expect(scrollBehavior).toBe("auto");
});
