import { expect, test, type Page } from "@playwright/test";

const email = process.env.MASTER02_E2E_ADMIN_EMAIL;
const password = process.env.MASTER02_E2E_ADMIN_PASSWORD;
const suffix = `${Date.now()}`;

async function signIn(page: Page) {
  await page.goto("/admin/login");
  await page.getByLabel("E-mail").fill(email ?? "");
  await page.getByLabel("Heslo").fill(password ?? "");
  await page.getByRole("button", { name: "Přihlásit se" }).click();
  await expect(page).toHaveURL(/\/admin$/u);
}

test("MASTER 02: partner admin change is rendered on the public site", async ({ page }) => {
  test.skip(!email || !password, "Requires isolated MASTER 02 test credentials.");
  const slug = `master02-partner-${suffix}`;
  const name = `MASTER 02 partner ${suffix}`;
  const websiteUrl = "https://example.com/master02";

  await signIn(page);
  await page.goto("/admin/partners");
  await page.getByLabel("Název").last().fill(name);
  await page.getByLabel("Interní slug").last().fill(slug);
  await page.getByLabel("Kategorie").last().selectOption({ label: "Oficiální partner" });
  await page.getByLabel("Webová adresa HTTPS").last().fill(websiteUrl);
  await page.getByLabel("Pořadí").last().fill("999");
  await page.getByLabel("Popis").last().fill("Izolovaný integrační záznam.");
  await page.getByLabel("Zdroj potvrzení").last().fill("MASTER 03 E2E approved fixture");
  await page.getByRole("button", { name: "Vytvořit partnera" }).click();
  await expect(page.getByRole("status")).toContainText("Změny byly uloženy");

  await page.goto("/partneri");
  await expect(page.getByText(name, { exact: true })).toHaveCount(0);

  await page.goto("/admin/partners");
  const partnerForm = page
    .locator("form")
    .filter({ has: page.locator(`input[name="slug"][value="${slug}"]`) });
  await partnerForm.getByLabel("Stav").selectOption("yes");
  await partnerForm.getByLabel("Zdroj potvrzení").fill("MASTER 03 E2E approved fixture");
  await partnerForm.getByRole("button", { name: "Uložit partnera" }).click();
  await expect(page.getByRole("status")).toContainText("Změny byly uloženy");

  await page.goto("/partneri");
  const publicPartnerLink = page.getByRole("link", { name: `${name} – otevře se v nové kartě` });
  await expect(publicPartnerLink).toHaveAttribute("href", websiteUrl);

  await page.goto("/admin/partners");
  await partnerForm.getByLabel("Název").fill(`${name} upravený`);
  await partnerForm.getByLabel("Stav").selectOption("no");
  await partnerForm.getByLabel("Zdroj potvrzení").fill("MASTER 03 E2E approved fixture");
  await partnerForm.getByRole("button", { name: "Uložit partnera" }).click();

  await page.goto("/partneri");
  await expect(page.getByText(`${name} upravený`)).toHaveCount(0);
});

test("MASTER 02: roster create, edit and archive flow reaches the public roster", async ({
  page,
}) => {
  test.skip(!email || !password, "Requires isolated MASTER 02 test credentials.");
  const slug = `master02-hrac-${suffix}`;
  const name = `MASTER 02 Hráč ${suffix}`;
  const updatedName = `${name} upravený`;

  await signIn(page);
  await page.goto("/admin/players");
  await page
    .getByRole("region", { name: "Přidat hráče" })
    .getByLabel("Jméno", { exact: true })
    .fill("MASTER 02");
  await page.getByLabel("Příjmení").fill(`Hráč ${suffix}`);
  await page.getByLabel("Veřejné jméno").fill(name);
  await page.getByLabel("Interní slug").fill(slug);
  await page.getByLabel("Pozice").first().selectOption("forward");
  await page
    .getByRole("region", { name: "Přidat hráče" })
    .getByLabel("Zdroj potvrzení")
    .fill("MASTER 03 E2E approved fixture");
  await page.getByRole("button", { name: "Vytvořit hráče" }).click();
  await expect(page.getByRole("status")).toContainText("Změny byly uloženy");

  await page.goto("/admin/players");
  const rosterForm = page.locator("form").filter({ hasText: slug });
  await rosterForm.getByLabel("Jméno").fill(updatedName);
  await rosterForm.getByLabel("Zdroj potvrzení").fill("MASTER 03 E2E approved fixture");
  await rosterForm.getByRole("button", { name: "Uložit hráče" }).click();
  await expect(page.getByRole("status")).toContainText("Změny byly uloženy");
  await page.goto("/hraci");
  await expect(page.getByRole("heading", { name: updatedName })).toBeVisible();

  await page.goto("/admin/players");
  const updatedRosterForm = page.locator("form").filter({ hasText: slug });
  await updatedRosterForm.getByLabel("Stav členství").selectOption("no");
  await updatedRosterForm.getByLabel("Zdroj potvrzení").fill("MASTER 03 E2E approved fixture");
  await updatedRosterForm.getByRole("button", { name: "Uložit hráče" }).click();
  await expect(page.getByRole("status")).toContainText("Změny byly uloženy");
  await page.goto("/hraci");
  await expect(page.getByRole("heading", { name: updatedName })).toHaveCount(0);
});

test("MASTER 02: match create, result update and public archive flow", async ({ page }) => {
  test.skip(!email || !password, "Requires isolated MASTER 02 test credentials.");
  const slug = `master02-zapas-${suffix}`;

  await signIn(page);
  await page.goto("/admin/matches");
  const opponentSelect = page.getByLabel("Soupeř");
  await opponentSelect.selectOption({ index: 1 });
  const opponentName = await opponentSelect.locator("option:checked").textContent();
  await page.getByLabel("Interní slug").fill(slug);
  await page.getByLabel("Výkop · místní čas").fill("2030-01-03T13:00");
  await page.getByLabel("Zdroj potvrzení").first().fill("MASTER 03 E2E approved fixture");
  await page.getByRole("button", { name: "Vytvořit zápas" }).click();
  await expect(page.getByRole("status")).toContainText("Změny byly uloženy");

  await page.goto(`/zapasy/${slug}`);
  await expect(
    page.getByRole("heading", { name: `SPARTA Sosnová A – ${opponentName?.trim() ?? ""}` }),
  ).toBeVisible();

  await page.goto("/admin/matches");
  const matchForm = page.locator("form").filter({ hasText: slug });
  await matchForm.getByLabel("Stav").selectOption("played");
  await matchForm.getByLabel("Skóre domácích").fill("2");
  await matchForm.getByLabel("Skóre hostů").fill("1");
  await matchForm.getByLabel("Zdroj potvrzení").fill("MASTER 03 E2E approved fixture");
  await matchForm.getByRole("button", { name: "Uložit zápas" }).click();
  await expect(page.getByRole("status")).toContainText("Změny byly uloženy");
  await page.goto(`/zapasy/${slug}`);
  await expect(page.locator('[aria-label="Skóre 2:1"]')).toBeVisible();
  await expect(page.getByText("Odehráno", { exact: true })).toBeVisible();

  await page.goto("/admin/matches");
  const updatedMatchForm = page.locator("form").filter({ hasText: slug });
  await updatedMatchForm.getByLabel("Veřejná viditelnost").selectOption("no");
  await updatedMatchForm.getByLabel("Zdroj potvrzení").fill("MASTER 03 E2E approved fixture");
  await updatedMatchForm.getByRole("button", { name: "Uložit zápas" }).click();
  await expect(page.getByRole("status")).toContainText("Změny byly uloženy");
  const archivedResponse = await page.goto(`/zapasy/${slug}`);
  expect(archivedResponse?.status()).toBe(404);
});

test("MASTER 02: published standings are edited only in a versioned draft", async ({ page }) => {
  test.skip(!email || !password, "Requires isolated MASTER 02 test credentials.");
  await signIn(page);
  await page.goto("/admin/standings");
  await page.getByRole("button", { name: "Vytvořit pracovní klon" }).first().click();
  await expect(page.getByRole("heading", { name: /pracovní verze/u })).toBeVisible();
  await expect(page.getByRole("status")).toContainText("Změny byly uloženy");
  await page.goto("/admin/standings");
  const firstStandingForm = page
    .locator("form")
    .filter({ has: page.getByRole("button", { name: "Uložit řádek" }) })
    .first();
  await firstStandingForm.getByLabel("Zdroj potvrzení").fill("MASTER 03 E2E approved fixture");
  await firstStandingForm.getByRole("button", { name: "Uložit řádek" }).click();
  await expect(page.getByRole("status")).toContainText("Změny byly uloženy");
  await page.goto("/admin/standings");
  await page.getByRole("button", { name: "Publikovat snapshot" }).click();
  await expect(page.getByRole("status")).toContainText("Změny byly uloženy");

  await page.goto("/tabulka");
  const spartaRow = page.locator("tr").filter({ hasText: "SPARTA Sosnová A" });
  await expect(spartaRow).toContainText("15");
});

test("MASTER 03: staff profile and seasonal role publish to the public team", async ({ page }) => {
  test.skip(!email || !password, "Requires isolated MASTER 03 test credentials.");
  const slug = `master03-vedeni-${suffix}`;
  const name = `MASTER 03 vedení ${suffix}`;

  await signIn(page);
  await page.goto("/admin/staff");
  const createProfileForm = page.locator("form").filter({
    has: page.locator('input[name="slug"]'),
  });
  await createProfileForm.getByLabel("Veřejné jméno").fill(name);
  await createProfileForm.getByLabel("Interní slug").fill(slug);
  await createProfileForm.getByLabel("Zdroj potvrzení").fill("MASTER 03 E2E approved fixture");
  await createProfileForm.getByRole("button", { name: "Vytvořit koncept" }).click();
  await expect(page.getByRole("status")).toContainText("Změny byly uloženy");

  await page.goto("/tymy/a-tym");
  await expect(page.getByText(name, { exact: true })).toHaveCount(0);

  await page.goto("/admin/staff");
  const profileForm = page
    .locator("form")
    .filter({ has: page.locator(`input[name="displayName"][value="${name}"]`) });
  await profileForm.getByLabel("Stav profilu").selectOption("published");
  await profileForm.getByLabel("Zdroj potvrzení").fill("MASTER 03 E2E approved fixture");
  await profileForm.getByRole("button", { name: "Uložit profil" }).click();
  await expect(page.getByRole("status")).toContainText("Změny byly uloženy");

  await page.goto("/admin/staff");
  const createMembershipForm = page.locator("form").filter({
    has: page.locator('select[name="staffMemberId"]'),
  });
  await createMembershipForm.getByLabel("Osoba").selectOption({ label: `${name} · ${slug}` });
  await createMembershipForm.getByLabel("Role").selectOption("team_manager");
  await createMembershipForm.getByLabel("Zdroj potvrzení").fill("MASTER 03 E2E approved fixture");
  await createMembershipForm.getByRole("button", { name: "Vytvořit skrytou roli" }).click();
  await expect(page.getByRole("status")).toContainText("Změny byly uloženy");

  await page.goto("/admin/staff");
  const membershipForms = page.locator("form").filter({
    has: page.locator('select[name="status"]'),
  });
  const createdMembership = membershipForms.filter({ hasText: name });
  await expect(createdMembership).toHaveCount(1);
  await createdMembership.getByLabel("Veřejná viditelnost").selectOption("active");
  await createdMembership.getByLabel("Zdroj potvrzení").fill("MASTER 03 E2E approved fixture");
  await createdMembership.getByRole("button", { name: "Uložit roli" }).click();
  await expect(page.getByRole("status")).toContainText("Změny byly uloženy");

  await page.goto("/tymy/a-tym");
  const publicLeadership = page.getByRole("region", { name: "Vedení a realizační tým" });
  const createdPublicStaff = publicLeadership.getByRole("listitem").filter({ hasText: name });
  await expect(createdPublicStaff.getByText(name, { exact: true })).toBeVisible();
  await expect(createdPublicStaff.getByText("Vedoucí týmu", { exact: true })).toBeVisible();

  await page.goto("/admin/staff");
  const updatedMembership = page
    .locator("form")
    .filter({ has: page.locator('select[name="status"]') })
    .filter({ hasText: name });
  await expect(updatedMembership).toHaveCount(1);
  await updatedMembership.getByLabel("Veřejná viditelnost").selectOption("inactive");
  await updatedMembership.getByLabel("Zdroj potvrzení").fill("MASTER 03 E2E approved fixture");
  await updatedMembership.getByRole("button", { name: "Uložit roli" }).click();
  await expect(page.getByRole("status")).toContainText("Změny byly uloženy");
  await page.goto("/tymy/a-tym");
  await expect(page.getByText(name, { exact: true })).toHaveCount(0);
});

test("MASTER 03: validated contact edits reach the public contact page", async ({ page }) => {
  test.skip(!email || !password, "Requires isolated MASTER 03 test credentials.");
  await signIn(page);
  await page.goto("/admin/settings");

  const original = {
    addressLine: await page.getByLabel("Ulice a číslo popisné").inputValue(),
    postalCode: await page.getByLabel("PSČ").inputValue(),
    city: await page.getByLabel("Obec").inputValue(),
    email: await page.getByLabel("Kontaktní e-mail").inputValue(),
    phone: await page.getByLabel("Telefon").inputValue(),
  };
  const testCity = `MASTER 03 ${suffix}`;
  const testEmail = `master03-${suffix}@example.invalid`;
  const saveContacts = async (values: typeof original) => {
    await page.goto("/admin/settings");
    await page.getByLabel("Ulice a číslo popisné").fill(values.addressLine);
    await page.getByLabel("PSČ").fill(values.postalCode);
    await page.getByLabel("Obec").fill(values.city);
    await page.getByLabel("Kontaktní e-mail").fill(values.email);
    await page.getByLabel("Telefon").fill(values.phone);
    await page.getByLabel("Zdroj potvrzení").fill("MASTER 03 E2E approved fixture");
    await page.getByRole("button", { name: "Uložit kontakty" }).click();
    await expect(page.getByRole("status")).toContainText("Změny byly uloženy");
  };

  try {
    await page.getByLabel("Zdroj potvrzení").fill("MASTER 03 E2E invalid-input check");
    await page.getByLabel("Kontaktní e-mail").fill("neplatny-email");
    await page
      .getByRole("region", { name: "Kontaktní údaje klubu" })
      .locator("form")
      .evaluate((form: HTMLFormElement) => {
        form.noValidate = true;
      });
    await page.getByRole("button", { name: "Uložit kontakty" }).click();
    await expect(page).toHaveURL(/\/admin\/settings\?error=invalid/u);
    await expect(
      page.getByText("Zkontrolujte zadané hodnoty a zkuste to znovu.", { exact: true }),
    ).toBeVisible();

    await saveContacts({
      ...original,
      city: testCity,
      email: testEmail,
      phone: "+420 123 456 789",
    });
    await page.goto("/kontakt");
    await expect(page.getByText(testCity, { exact: true })).toBeVisible();
    await expect(page.getByRole("link", { name: testEmail })).toHaveAttribute(
      "href",
      `mailto:${testEmail}`,
    );
    await expect(page.getByRole("link", { name: "+420 123 456 789" })).toHaveAttribute(
      "href",
      "tel:+420123456789",
    );
  } finally {
    await saveContacts(original);
  }
});
