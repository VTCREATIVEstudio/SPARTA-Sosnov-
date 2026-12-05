import { randomUUID } from "node:crypto";

import { expect, test, type Page } from "@playwright/test";

const adminEmail = process.env.ADMIN_FINAL_E2E_ADMIN_EMAIL;
const adminPassword = process.env.ADMIN_FINAL_E2E_ADMIN_PASSWORD;
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;

function isolatedCiRuntime() {
  if (process.env.CI !== "true" || !adminEmail || !adminPassword || !supabaseUrl) return false;
  try {
    return ["127.0.0.1", "localhost"].includes(new URL(supabaseUrl).hostname);
  } catch {
    return false;
  }
}

async function signIn(page: Page) {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/admin/login");
  await page.getByLabel("E-mail").fill(adminEmail ?? "");
  await page.getByLabel("Heslo").fill(adminPassword ?? "");
  await page.getByRole("button", { name: "Přihlásit se" }).click();
  await expect(page).toHaveURL(/\/admin$/u);
}

test("ADMIN FINAL: mobile audit history is filterable and exposes no changed values", async ({
  page,
}) => {
  test.skip(process.env.CI !== "true", "E2E mutace se spouštějí pouze v izolovaném CI.");
  expect(isolatedCiRuntime(), "CI musí předat syntetický účet a loopback Supabase.").toBe(true);

  const suffix = randomUUID().slice(0, 8);
  const marker = `ADMIN_FINAL_AUDIT_VALUE_${suffix}`;
  const partnerName = `Syntetický audit E2E ${suffix}`;
  const slug = `admin-final-audit-${suffix}`;

  await signIn(page);
  await page.goto("/admin/partners");
  await page.getByLabel("Název").last().fill(partnerName);
  await page.getByLabel("Interní slug").last().fill(slug);
  await page.getByLabel("Kategorie").last().selectOption({ label: "Oficiální partner" });
  await page.getByLabel("Webová adresa HTTPS").last().fill("");
  await page.getByLabel("Pořadí").last().fill("999");
  await page.getByLabel("Popis").last().fill(marker);
  await page.getByLabel("Zdroj potvrzení").last().fill(marker);
  await page.getByRole("button", { name: "Vytvořit partnera" }).click();
  await expect(page.getByRole("status")).toContainText("Změny byly uloženy");

  await page.goto("/admin/history");
  const filterForm = page.locator('form[action="/admin/history"]');
  await filterForm.getByLabel("Typ události").selectOption("create");
  await filterForm.getByLabel("Modul").fill("partners");
  await filterForm.getByRole("button", { name: "Filtrovat" }).click();
  await expect(page).toHaveURL(/action=create/u);
  await expect(page).toHaveURL(/resourceType=partners/u);

  const history = page.getByRole("table", { name: "Změny v administraci" });
  await expect(history).toBeVisible();
  await expect(history.getByRole("columnheader", { name: "Rozsah" })).toBeVisible();
  await expect(history.getByText("partners", { exact: true }).first()).toBeVisible();
  await expect(history.getByRole("button")).toHaveCount(0);
  await expect(history.getByRole("link")).toHaveCount(0);
  await expect(page.getByText(marker)).toHaveCount(0);
  await expect(filterForm).toHaveAttribute("method", "get");
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(
    true,
  );
});

test("ADMIN FINAL: mobile admin navigation works with keyboard", async ({ page }) => {
  test.skip(process.env.CI !== "true", "E2E se spouštějí pouze v izolovaném CI.");
  expect(isolatedCiRuntime(), "CI musí předat syntetický účet a loopback Supabase.").toBe(true);
  await signIn(page);
  await page.setViewportSize({ width: 320, height: 844 });
  await page.goto("/admin");

  const mobileNavigation = page.getByRole("navigation", { name: "Rychlá navigace" });
  await expect(mobileNavigation.getByRole("link", { name: "Hráči", exact: true })).toBeVisible();

  await page.keyboard.press("Tab");
  const skipLink = page.getByRole("link", { name: "Přeskočit navigaci" });
  await expect(skipLink).toBeFocused();
  await page.keyboard.press("Enter");
  const main = page.locator("#admin-main");
  await expect(main).toBeFocused();

  let matchesLinkFocused = false;
  for (let index = 0; index < 60; index += 1) {
    const activeHref = await page.evaluate(() => document.activeElement?.getAttribute("href"));
    if (activeHref === "/admin/matches") {
      matchesLinkFocused = true;
      break;
    }
    await page.keyboard.press("Tab");
  }
  expect(matchesLinkFocused, "Klávesnice musí dojít na odkaz Zápasy.").toBe(true);
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/admin\/matches/u);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(
    true,
  );
});

test("ADMIN FINAL: record lists stay visible and compact on desktop and mobile", async ({
  page,
}) => {
  test.skip(process.env.CI !== "true", "E2E se spouštějí pouze v izolovaném CI.");
  expect(isolatedCiRuntime(), "CI musí předat syntetický účet a loopback Supabase.").toBe(true);
  await signIn(page);

  const recordEditors = [
    { route: "/admin/players", name: /^Upravit hráče /u, field: "Jméno" },
    { route: "/admin/partners", name: /^Upravit partnera /u, field: "Název" },
    { route: "/admin/staff", name: /^Upravit profil /u, field: "Veřejné jméno" },
    { route: "/admin/staff", name: /^Upravit roli /u, field: /^Role/u },
  ] as const;

  for (const width of [1440, 320]) {
    await page.setViewportSize({ width, height: 900 });

    for (const record of recordEditors) {
      await page.goto(record.route);
      const editSummary = page.getByRole("button", { name: record.name }).first();
      await expect(
        editSummary,
        `${record.route} musí zobrazit editovatelný záznam na ${width}px`,
      ).toBeVisible();

      const disclosure = page.locator("details").filter({ has: editSummary }).first();
      const editor = disclosure.locator("form");
      await expect(editor).not.toBeVisible();
      await editSummary.click();
      await expect(editor.getByLabel(record.field)).toBeVisible();
      await expect(page.getByRole("button", { name: record.name }).first()).toBeVisible();
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
      ).toBe(true);
    }
  }
});
