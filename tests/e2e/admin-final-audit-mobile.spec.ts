import { randomUUID } from "node:crypto";

import { expect, test, type Locator, type Page } from "@playwright/test";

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

async function fillEvidence(form: Locator, detail: string) {
  await form.getByLabel("Zdroj potvrzení").fill(`ADMIN FINAL synthetic E2E ${detail}`);
}

async function expectSaved(page: Page) {
  await expect(page.getByRole("status")).toContainText("Změny byly uloženy");
}

test("ADMIN FINAL: login screen screenshot at mobile and desktop widths", async ({ page }) => {
  test.skip(process.env.CI !== "true", "Screenshoty akceptace se ukládají v izolovaném CI.");

  for (const viewport of [
    { width: 390, height: 844 },
    { width: 1440, height: 900 },
  ]) {
    await page.setViewportSize(viewport);
    await page.goto("/admin/login");
    await expect(page.getByLabel("E-mail")).toBeVisible();
    await expect(page.getByLabel("Heslo")).toBeVisible();
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
    ).toBe(true);
    await page.screenshot({
      fullPage: true,
      path: `test-results/admin-final-record-list-login-${viewport.width}.png`,
    });
  }
});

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
  test.setTimeout(120_000);
  test.skip(process.env.CI !== "true", "E2E se spouštějí pouze v izolovaném CI.");
  expect(isolatedCiRuntime(), "CI musí předat syntetický účet a loopback Supabase.").toBe(true);
  await signIn(page);

  const suffix = randomUUID().replaceAll("-", "").slice(0, 12);
  const teamSeasonId = "33333333-3333-4333-8333-333333333333";
  const evidence = `responsive-list-${suffix}`;
  const playerName = `ADMIN FINAL syntetický hráč ${suffix}`;
  const playerSlug = `admin-final-list-player-${suffix}`;
  const partnerName = `ADMIN FINAL syntetický partner ${suffix}`;
  const partnerSlug = `admin-final-list-partner-${suffix}`;
  const staffName = `ADMIN FINAL syntetické vedení ${suffix}`;
  const staffSlug = `admin-final-list-staff-${suffix}`;

  await page.goto(`/admin/players?teamSeason=${teamSeasonId}&status=all`);
  const playerCreateDisclosure = page.locator("details[aria-labelledby='roster-create-title']");
  await expect(playerCreateDisclosure).not.toHaveAttribute("open");
  await playerCreateDisclosure.locator("summary").click();
  const playerCreateForm = playerCreateDisclosure.locator("form");
  await playerCreateForm.getByLabel("Jméno", { exact: true }).fill("Synthetic");
  await playerCreateForm.getByLabel("Příjmení").fill(`E2E ${suffix}`);
  await playerCreateForm.getByLabel("Veřejné jméno").fill(playerName);
  await playerCreateForm.getByLabel("Interní slug").fill(playerSlug);
  await playerCreateForm.getByLabel("Pozice").selectOption("forward");
  await fillEvidence(playerCreateForm, evidence);
  await playerCreateForm.getByRole("button", { name: "Vytvořit hráče" }).click();
  await expectSaved(page);

  await page.goto("/admin/partners?status=all");
  const partnerCreateForm = page.locator("section[aria-labelledby='partner-create-title'] form");
  await partnerCreateForm.getByLabel("Název").fill(partnerName);
  await partnerCreateForm.getByLabel("Interní slug").fill(partnerSlug);
  const partnerTier = partnerCreateForm.getByLabel("Kategorie");
  const partnerTierValues = await partnerTier
    .locator("option")
    .evaluateAll((options) =>
      options.map((option) => (option as HTMLOptionElement).value).filter(Boolean),
    );
  expect(
    partnerTierValues.length,
    "CI seed musí mít aktivní partnerskou kategorii",
  ).toBeGreaterThan(0);
  await partnerTier.selectOption(partnerTierValues[0]!);
  await partnerCreateForm.getByLabel("Pořadí").fill("9999");
  await partnerCreateForm.getByLabel("Popis").fill("Syntetický záznam pro responzivní E2E.");
  await fillEvidence(partnerCreateForm, evidence);
  await partnerCreateForm.getByRole("button", { name: "Vytvořit partnera" }).click();
  await expectSaved(page);

  await page.goto(`/admin/staff?teamSeason=${teamSeasonId}`);
  const staffCreateForm = page.locator("section[aria-labelledby='staff-create-title'] form");
  await staffCreateForm.getByLabel("Veřejné jméno").fill(staffName);
  await staffCreateForm.getByLabel("Interní slug").fill(staffSlug);
  await fillEvidence(staffCreateForm, evidence);
  await staffCreateForm.getByRole("button", { name: "Vytvořit koncept" }).click();
  await expectSaved(page);

  await page.goto(
    `/admin/staff?teamSeason=${teamSeasonId}&q=${encodeURIComponent(staffName)}&profileStatus=all`,
  );
  const profileSummary = page.locator("summary").filter({ hasText: `Upravit profil ${staffName}` });
  await expect(profileSummary).toHaveCount(1);
  await profileSummary.click();
  const profileForm = page.locator("details").filter({ has: profileSummary }).locator("form");
  await profileForm.getByLabel("Stav profilu").selectOption("published");
  await fillEvidence(profileForm, evidence);
  await profileForm.getByRole("button", { name: "Uložit profil" }).click();
  await expectSaved(page);

  await page.goto(`/admin/staff?teamSeason=${teamSeasonId}`);
  const membershipCreateForm = page.locator(
    "section[aria-labelledby='staff-membership-create-title'] form",
  );
  await membershipCreateForm
    .getByLabel("Osoba")
    .selectOption({ label: `${staffName} · ${staffSlug}` });
  await membershipCreateForm.getByLabel("Role").selectOption("team_manager");
  await fillEvidence(membershipCreateForm, evidence);
  await membershipCreateForm.getByRole("button", { name: "Vytvořit skrytou roli" }).click();
  await expectSaved(page);

  const recordEditors = [
    {
      route: `/admin/players?teamSeason=${teamSeasonId}&q=${encodeURIComponent(playerName)}&status=all`,
      name: `Upravit hráče ${playerName}`,
      field: "Jméno",
      screenshot: "players",
    },
    {
      route: `/admin/partners?q=${encodeURIComponent(partnerName)}&status=all`,
      name: `Upravit partnera ${partnerName}`,
      field: "Název",
      screenshot: "partners",
    },
    {
      route: `/admin/staff?teamSeason=${teamSeasonId}&q=${encodeURIComponent(staffName)}&profileStatus=all`,
      name: `Upravit profil ${staffName}`,
      field: "Veřejné jméno",
      screenshot: "staff-profile",
    },
    {
      route: `/admin/staff?teamSeason=${teamSeasonId}&memberQ=${encodeURIComponent(staffName)}&memberStatus=all`,
      name: new RegExp(`^Upravit roli .+ · ${staffName}$`, "u"),
      field: /^Role/u,
      screenshot: "staff-membership",
    },
  ] as const;

  for (const width of [1440, 1024, 768, 390, 320]) {
    await page.setViewportSize({ width, height: 900 });

    for (const record of recordEditors) {
      await page.goto(record.route);
      const editSummaries = page.locator("summary").filter({ hasText: record.name });
      await expect(editSummaries).toHaveCount(1);
      const editSummary = editSummaries.first();
      await expect(
        editSummary,
        `${record.route} musí zobrazit editovatelný záznam na ${width}px`,
      ).toBeVisible();

      const disclosure = page.locator("details").filter({ has: editSummary }).first();
      const editor = disclosure.locator("form");
      await expect(editor).not.toBeVisible();
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
        `${record.route} nesmí přetékat při zavřeném editoru na ${width}px`,
      ).toBe(true);
      await page.screenshot({
        path: `test-results/admin-final-record-list-${record.screenshot}-${width}.png`,
        fullPage: true,
      });
      await editSummary.focus();
      await page.keyboard.press("Space");
      await expect(disclosure).toHaveAttribute("open", "");
      await expect(editor).toBeVisible();
      await page.keyboard.press("Space");
      await expect(disclosure).not.toHaveAttribute("open", "");
      await expect(editor).not.toBeVisible();
      await page.keyboard.press("Enter");
      await expect(editor.getByLabel(record.field)).toBeVisible();
      await expect(disclosure).toHaveAttribute("open", "");
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
        `${record.route} nesmí přetékat při otevřeném editoru na ${width}px`,
      ).toBe(true);
    }
  }
});
