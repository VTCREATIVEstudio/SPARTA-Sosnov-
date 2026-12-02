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
  await page.getByRole("button", { name: "Vytvořit partnera" }).click();
  await expect(page.getByRole("status")).toContainText("Změny byly uloženy");

  await page.goto("/partneri");
  const publicPartnerLink = page.getByRole("link", { name: `${name} – otevře se v nové kartě` });
  await expect(publicPartnerLink).toHaveAttribute("href", websiteUrl);

  await page.goto("/admin/partners");
  const partnerForm = page
    .locator("form")
    .filter({ has: page.locator(`input[name="slug"][value="${slug}"]`) });
  await partnerForm.getByLabel("Název").fill(`${name} upravený`);
  await partnerForm.getByLabel("Stav").selectOption("no");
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
  await page.getByRole("button", { name: "Vytvořit hráče" }).click();
  await expect(page.getByRole("status")).toContainText("Změny byly uloženy");

  const rosterForm = page.locator("form").filter({ hasText: slug });
  await rosterForm.getByLabel("Jméno").fill(updatedName);
  await rosterForm.getByRole("button", { name: "Uložit hráče" }).click();
  await expect(page.getByRole("status")).toContainText("Změny byly uloženy");
  await page.goto("/hraci");
  await expect(page.getByRole("heading", { name: updatedName })).toBeVisible();

  await page.goto("/admin/players");
  const updatedRosterForm = page.locator("form").filter({ hasText: slug });
  await updatedRosterForm.getByLabel("Stav členství").selectOption("no");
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
  await matchForm.getByRole("button", { name: "Uložit zápas" }).click();
  await expect(page.getByRole("status")).toContainText("Změny byly uloženy");
  await page.goto(`/zapasy/${slug}`);
  await expect(page.locator('[aria-label="Skóre 2:1"]')).toBeVisible();
  await expect(page.getByText("Odehráno", { exact: true })).toBeVisible();

  await page.goto("/admin/matches");
  const updatedMatchForm = page.locator("form").filter({ hasText: slug });
  await updatedMatchForm.getByLabel("Veřejná viditelnost").selectOption("no");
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
  await page.getByRole("button", { name: "Uložit řádek" }).first().click();
  await page.getByRole("button", { name: "Publikovat snapshot" }).click();
  await expect(page.getByRole("status")).toContainText("Změny byly uloženy");

  await page.goto("/tabulka");
  const spartaRow = page.locator("tr").filter({ hasText: "SPARTA Sosnová A" });
  await expect(spartaRow).toContainText("15");
});
