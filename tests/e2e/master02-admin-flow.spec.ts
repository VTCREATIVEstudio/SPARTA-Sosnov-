import { randomUUID } from "node:crypto";

import { expect, test, type Locator, type Page } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";
import sharp from "sharp";

const email = process.env.ADMIN_FINAL_E2E_ADMIN_EMAIL;
const password = process.env.ADMIN_FINAL_E2E_ADMIN_PASSWORD;
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SECRET_KEY;
const anonymousKey =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

type SyntheticE2eClient = {
  // CI creates synthetic tables by replaying the migrations before this fixture runs.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  from: (table: string) => any;
};

const seed = {
  teamSeasonId: "33333333-3333-4333-8333-333333333333",
  competitionEditionId: "55555555-5555-4555-8555-555555555555",
} as const;

function isLoopbackSupabase() {
  if (!supabaseUrl) return false;
  try {
    const url = new URL(supabaseUrl);
    return url.protocol === "http:" && ["127.0.0.1", "localhost", "::1"].includes(url.hostname);
  } catch {
    return false;
  }
}

const isolatedCiAvailable =
  process.env.CI === "true" &&
  Boolean(email && password && serviceKey && anonymousKey) &&
  isLoopbackSupabase();

function serviceClient() {
  if (!supabaseUrl || !serviceKey || !isLoopbackSupabase()) {
    throw new Error("Service client je povolen jen proti loopback Supabase v CI.");
  }
  return createClient(supabaseUrl, serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  }) as unknown as SyntheticE2eClient;
}

// The service client targets an ephemeral schema and several fixture rows are generated at runtime.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function resultData<T = any>(result: unknown, label: string): T {
  const typedResult = result as {
    data: unknown;
    error: Readonly<{ message: string }> | null;
  };
  if (typedResult.error || typedResult.data === null) {
    throw new Error(`${label}: ${typedResult.error?.message ?? "chybí data"}`);
  }
  return typedResult.data as T;
}

function suffix() {
  return randomUUID().replaceAll("-", "").slice(0, 12);
}

async function signIn(page: Page) {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/admin/login");
  await page.getByLabel("E-mail").fill(email ?? "");
  await page.getByLabel("Heslo").fill(password ?? "");
  await page.getByRole("button", { name: "Přihlásit se" }).click();
  await expect(page).toHaveURL(/\/admin$/u);
}

async function expectSaved(page: Page) {
  await expect(page.getByRole("status")).toContainText("Změny byly uloženy");
}

async function fillEvidence(form: Locator, detail: string) {
  await form.getByLabel("Zdroj potvrzení").fill(`ADMIN FINAL synthetic E2E ${detail}`);
}

function formWithHiddenValue(page: Page, name: string, value: string) {
  return page.locator("form").filter({
    has: page.locator(`input[name="${name}"][value="${value}"]`),
  });
}

async function openRecordEditor(form: Locator) {
  const disclosure = form.locator("xpath=ancestor::details[1]");
  if ((await disclosure.count()) > 0) await disclosure.locator("summary").click();
}

async function assertMobileWidth(page: Page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(
    true,
  );
}

async function uploadApprovedMedia(
  page: Page,
  target: "player_photo" | "partner_logo",
  detail: string,
) {
  const altText = `ADMIN FINAL synthetic ${target} ${detail}`;
  await page.goto("/admin/media");
  const form = page.getByRole("region", { name: "Nahrát hotový obrázek" });
  await form.getByLabel("Cíl obrázku").selectOption(target);
  await form.getByLabel("Soubor", { exact: true }).setInputFiles({
    name: `admin-final-${target}-${detail}.png`,
    mimeType: "image/png",
    buffer: await sharp({
      create: {
        width: 320,
        height: 320,
        channels: 3,
        background: { r: 39, g: 34, b: 19 },
      },
    })
      .png()
      .toBuffer(),
  });
  await form.getByLabel("Alternativní text").fill(altText);
  await form.getByLabel("Zdroj nebo provenience").fill(`Synthetic E2E ${detail}`);
  await form.getByLabel("Držitel práv").fill("Syntetický test, bez produkčního použití");
  await form.locator('input[name="rightsConfirmed"]').check();
  const responsePromise = page.waitForResponse(
    (response) =>
      response.url().endsWith("/api/admin/media/upload") && response.request().method() === "POST",
  );
  await form.getByRole("button", { name: "Nahrát do knihovny" }).click();
  const response = await responsePromise;
  expect(response.status()).toBe(201);
  const payload = (await response.json()) as { asset: { id: string }; status: string };
  expect(payload.status).toBe("ready");
  return { id: payload.asset.id, altText };
}

test.describe("ADMIN FINAL: mobilní CRUD v izolované CI", () => {
  test.describe.configure({ mode: "serial" });
  test.skip(
    process.env.CI !== "true",
    "Tento zapisující synthetic E2E balík se spouští pouze v izolovaném CI.",
  );

  let standingsSourceId: string | null = null;
  let standingsEditionId: string | null = null;
  let standingsFixtureInitialized = false;
  let standingsSourceName = "";

  test.beforeAll(async () => {
    expect(
      isolatedCiAvailable,
      "CI=true vyžaduje ADMIN_FINAL_E2E credentials, service key a HTTP loopback Supabase; E2E nesmí přeskočit ani zapisovat jinam.",
    ).toBe(true);
    const service = serviceClient();
    const edition = resultData(
      await service
        .from("competition_editions")
        .select("id")
        .eq("id", seed.competitionEditionId)
        .single(),
      "CI seed chybí syntetická soutěžní edice 55555555-5555-4555-8555-555555555555",
    );
    const teamSeason = resultData(
      await service
        .from("team_seasons")
        .select("id, is_active")
        .eq("id", seed.teamSeasonId)
        .single(),
      "CI seed chybí syntetická týmová sezona 33333333-3333-4333-8333-333333333333",
    );
    expect(teamSeason.is_active, "syntetická týmová sezona musí být aktivní").toBe(true);
    const competitionEntry = resultData(
      await service
        .from("competition_team_entries")
        .select("id")
        .eq("competition_edition_id", edition.id)
        .eq("team_season_id", teamSeason.id)
        .maybeSingle(),
      "CI seed chybí vazba syntetického týmu na soutěžní edici",
    );
    expect(competitionEntry).toBeTruthy();

    const existingSnapshots = resultData(
      await service
        .from("standing_snapshots")
        .select("id")
        .eq("competition_edition_id", edition.id),
      "Nepodařilo se ověřit izolaci syntetických standings",
    );
    expect(
      existingSnapshots,
      "CI standings edice musí začínat prázdná, aby test nepřepínal žádnou klubovou publikovanou verzi",
    ).toHaveLength(0);
    const existingCrosswalk = resultData(
      await service
        .from("standing_participant_crosswalk")
        .select("id")
        .eq("competition_edition_id", edition.id),
      "Nepodařilo se ověřit crosswalk syntetické edice",
    );
    expect(
      existingCrosswalk,
      "syntetická standings edice musí začínat bez crosswalku",
    ).toHaveLength(0);

    standingsEditionId = edition.id;
    standingsFixtureInitialized = true;
    const id = suffix();
    standingsSourceName = `ADMIN FINAL synthetic standings ${id}`;
    resultData(
      await service
        .from("standing_participant_crosswalk")
        .insert({
          competition_edition_id: edition.id,
          source_name: standingsSourceName,
          normalized_source_name: standingsSourceName.toLocaleLowerCase("en-US"),
          team_season_id: teamSeason.id,
          opponent_id: null,
          match_method: "internal_created",
          decision_note: "Synthetic-only ADMIN FINAL mobile E2E fixture.",
        })
        .select("id")
        .single(),
      "Nepodařilo se založit izolovaný standings crosswalk",
    );
  });

  test.afterAll(async () => {
    if (!standingsFixtureInitialized || !standingsEditionId) return;
    const service = serviceClient();
    const snapshots = resultData(
      await service
        .from("standing_snapshots")
        .select("id")
        .eq("competition_edition_id", standingsEditionId),
      "Nepodařilo se načíst syntetické standings verze pro cleanup",
    ) as Array<{ id: string }>;
    for (const snapshot of snapshots) {
      const unpublish = await service
        .from("standing_snapshots")
        .update({ is_published: false })
        .eq("id", snapshot.id);
      if (unpublish.error)
        throw new Error(`Cleanup standings unpublish: ${unpublish.error.message}`);
    }
    for (const snapshot of snapshots) {
      const archive = await service
        .from("standing_snapshots")
        .update({ is_archived: true })
        .eq("id", snapshot.id);
      if (archive.error) throw new Error(`Cleanup standings archive: ${archive.error.message}`);
    }
  });

  test("partner se zveřejní a následně archivuje", async ({ page }) => {
    await signIn(page);
    const id = suffix();
    const logo = await uploadApprovedMedia(page, "partner_logo", id);
    await page.goto("/admin/partners");

    const slug = `admin-final-synthetic-partner-${id}`;
    const name = `ADMIN FINAL synthetic partner ${id}`;
    const websiteUrl = `https://example.invalid/${id}`;
    const createForm = page.locator("section[aria-labelledby='partner-create-title'] form");
    await createForm.getByLabel("Název").fill(name);
    await createForm.getByLabel("Interní slug").fill(slug);
    const tierSelect = createForm.getByLabel("Kategorie");
    const tierValues = await tierSelect
      .locator("option")
      .evaluateAll((options) =>
        options.map((option) => (option as HTMLOptionElement).value).filter(Boolean),
      );
    expect(tierValues.length, "CI seed musí mít aktivní partnerskou kategorii").toBeGreaterThan(0);
    await tierSelect.selectOption(tierValues[0]!);
    await createForm.getByLabel("Webová adresa HTTPS").fill(websiteUrl);
    await createForm.getByLabel("Schválené logo").selectOption(logo.id);
    await createForm.getByLabel("Pořadí").fill("9999");
    await createForm.getByLabel("Popis").fill(`Syntetický partner pro izolovaný test ${id}.`);
    await fillEvidence(createForm, id);
    await createForm.getByRole("button", { name: "Vytvořit partnera" }).click();
    await expectSaved(page);

    const service = serviceClient();
    const partner = resultData(
      await service
        .from("partners")
        .select("id, is_active, logo_media_id")
        .eq("slug", slug)
        .single(),
      "Syntetický partner se neuložil",
    );
    expect(partner).toMatchObject({ is_active: false, logo_media_id: logo.id });

    await page.goto(`/admin/partners?q=${encodeURIComponent(name)}&status=archived`);
    const partnerForm = formWithHiddenValue(page, "id", partner.id);
    await expect(partnerForm).toHaveCount(1);
    await openRecordEditor(partnerForm);
    await partnerForm.getByLabel("Stav").selectOption("yes");
    await fillEvidence(partnerForm, id);
    await partnerForm.getByRole("button", { name: "Uložit partnera" }).click();
    await expectSaved(page);
    expect(
      resultData(
        await service.from("partners").select("is_active").eq("id", partner.id).single(),
        "Aktivace syntetického partnera se neuložila",
      ).is_active,
    ).toBe(true);
    await page.goto("/partneri");
    const publicPartner = page.locator("li").filter({ hasText: name });
    await expect(publicPartner.getByText(name, { exact: true })).toBeVisible();
    const logoSource = await publicPartner.locator("img").getAttribute("src");
    expect(logoSource).toContain(logo.id);
    expect((await page.request.get(new URL(logoSource!, page.url()).toString())).status()).toBe(
      200,
    );

    await page.goto(`/admin/partners?q=${encodeURIComponent(name)}&status=active`);
    const activePartnerForm = formWithHiddenValue(page, "id", partner.id);
    await openRecordEditor(activePartnerForm);
    await activePartnerForm.getByLabel("Stav").selectOption("no");
    await fillEvidence(activePartnerForm, id);
    await activePartnerForm.getByRole("button", { name: "Uložit partnera" }).click();
    await expectSaved(page);
    expect(
      resultData(
        await service.from("partners").select("is_active").eq("id", partner.id).single(),
        "Archivace syntetického partnera se neuložila",
      ).is_active,
    ).toBe(false);
    await page.goto("/partneri");
    await expect(page.getByText(name, { exact: true })).toHaveCount(0);
    expect(
      (
        await page.request.get(new URL(`/api/media/public/${logo.id}`, page.url()).toString())
      ).status(),
    ).toBe(404);
    await assertMobileWidth(page);
  });

  test("hráčská identita a sezonní členství se archivují bez smazání", async ({ page }) => {
    await signIn(page);
    const id = suffix();
    const photo = await uploadApprovedMedia(page, "player_photo", id);
    const slug = `admin-final-synthetic-player-${id}`;
    const name = `ADMIN FINAL synthetic hráč ${id}`;
    const updatedName = `${name} upravený`;
    await page.setViewportSize({ width: 320, height: 844 });
    await page.goto(`/admin/players?teamSeason=${seed.teamSeasonId}&status=all`);
    const createDisclosure = page.locator("details[aria-labelledby='roster-create-title']");
    await expect(createDisclosure).not.toHaveAttribute("open");
    await createDisclosure.locator("summary").click();
    const createForm = createDisclosure.locator("form");
    await createForm.evaluate((form) => form.setAttribute("novalidate", ""));
    await createForm.getByRole("button", { name: "Vytvořit hráče" }).click();
    await expect(page).toHaveURL(/error=player-create-invalid/u);
    await expect(createDisclosure).toHaveAttribute("open", "");
    await expect(createDisclosure.getByRole("alert")).toContainText(
      "Zkontrolujte zadané hodnoty a zkuste to znovu.",
    );
    await page.screenshot({
      path: "test-results/admin-final-record-list-player-create-error-320.png",
      fullPage: true,
    });
    await assertMobileWidth(page);
    await createForm.getByLabel("Jméno", { exact: true }).fill("Synthetic");
    await createForm.getByLabel("Příjmení").fill(`E2E ${id}`);
    await createForm.getByLabel("Veřejné jméno").fill(name);
    await createForm.getByLabel("Interní slug").fill(slug);
    await createForm.getByLabel("Pozice").selectOption("forward");
    await fillEvidence(createForm, id);
    await createForm.getByRole("button", { name: "Vytvořit hráče" }).click();
    await expectSaved(page);

    const service = serviceClient();
    const player = resultData(
      await service
        .from("players")
        .select("id, display_name, publication_status")
        .eq("slug", slug)
        .single(),
      "Syntetická hráčská identita se neuložila",
    );
    expect(player).toMatchObject({ display_name: name, publication_status: "published" });
    const membership = resultData(
      await service
        .from("player_team_memberships")
        .select("id, status, team_season_id")
        .eq("player_id", player.id)
        .single(),
      "Syntetické sezonní členství se neuložilo",
    );
    expect(membership).toMatchObject({ status: "active", team_season_id: seed.teamSeasonId });

    await page.goto(
      `/admin/players?teamSeason=${seed.teamSeasonId}&q=${encodeURIComponent(name)}&status=all`,
    );
    const playerForm = formWithHiddenValue(page, "membershipId", membership.id);
    await expect(playerForm).toHaveCount(1);
    await openRecordEditor(playerForm);
    await expect(playerForm.getByLabel("Schválená fotografie")).toBeVisible();
    await assertMobileWidth(page);
    await page.screenshot({
      fullPage: true,
      path: "test-results/admin-final-record-list-player-editor-320.png",
    });
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.screenshot({
      fullPage: true,
      path: "test-results/admin-final-record-list-player-editor-1440.png",
    });
    await page.setViewportSize({ width: 320, height: 844 });
    await playerForm.getByLabel("Schválená fotografie").selectOption(photo.id);
    await fillEvidence(playerForm, id);
    await playerForm.getByRole("button", { name: "Uložit hráče" }).click();
    await expectSaved(page);
    expect(
      resultData(
        await service.from("players").select("photo_media_id").eq("id", player.id).single(),
        "Schválená fotografie se nepřiřadila k hráči",
      ).photo_media_id,
    ).toBe(photo.id);
    await page.goto(`/hraci/${slug}`);
    const publicPhoto = page.getByRole("img", { name: photo.altText });
    await expect(publicPhoto).toBeVisible();
    const publicPhotoSource = await publicPhoto.getAttribute("src");
    expect(publicPhotoSource).toContain(photo.id);
    expect(
      (await page.request.get(new URL(publicPhotoSource!, page.url()).toString())).status(),
    ).toBe(200);

    await page.goto(
      `/admin/players?teamSeason=${seed.teamSeasonId}&q=${encodeURIComponent(name)}&status=all`,
    );
    const namedPlayerForm = formWithHiddenValue(page, "membershipId", membership.id);
    await openRecordEditor(namedPlayerForm);
    await namedPlayerForm.getByLabel("Jméno", { exact: true }).fill(updatedName);
    await fillEvidence(namedPlayerForm, id);
    await namedPlayerForm.getByRole("button", { name: "Uložit hráče" }).click();
    await expectSaved(page);
    const updatedPlayer = resultData(
      await service.from("players").select("display_name").eq("id", player.id).single(),
      "Úprava syntetické hráčské identity se neuložila",
    );
    expect(updatedPlayer.display_name).toBe(updatedName);

    await page.goto(
      `/admin/players?teamSeason=${seed.teamSeasonId}&q=${encodeURIComponent(updatedName)}&status=all`,
    );
    const updatedMembershipForm = formWithHiddenValue(page, "membershipId", membership.id);
    await openRecordEditor(updatedMembershipForm);
    await updatedMembershipForm.getByLabel("Stav členství").selectOption("no");
    await fillEvidence(updatedMembershipForm, id);
    await updatedMembershipForm.getByRole("button", { name: "Uložit hráče" }).click();
    await expectSaved(page);
    expect(
      resultData(
        await service
          .from("player_team_memberships")
          .select("status")
          .eq("id", membership.id)
          .single(),
        "Archivace syntetického sezonního členství se neuložila",
      ).status,
    ).toBe("inactive");
    await page.goto("/hraci");
    await expect(page.getByRole("heading", { name: updatedName, exact: true })).toHaveCount(0);
    expect(
      (await page.request.get(new URL(`/hraci/${slug}`, page.url()).toString())).status(),
    ).toBe(404);
    expect(
      (
        await page.request.get(new URL(`/api/media/public/${photo.id}`, page.url()).toString())
      ).status(),
    ).toBe(404);
    await assertMobileWidth(page);
  });

  test("zápas odděluje sportovní stav, veřejnou viditelnost a archivaci", async ({ page }) => {
    await signIn(page);
    await page.setViewportSize({ width: 320, height: 844 });
    await page.goto("/admin/matches");

    const createDisclosure = page.locator("details[aria-labelledby='match-create-title']");
    await expect(createDisclosure).not.toHaveAttribute("open");
    await createDisclosure.locator("summary").click();
    await expect(createDisclosure).toHaveAttribute("open");

    const id = suffix();
    const opponentSelect = page.getByLabel("Soupeř", { exact: true });
    const opponentValues = await opponentSelect
      .locator("option")
      .evaluateAll((options) =>
        options.map((option) => (option as HTMLOptionElement).value).filter(Boolean),
      );
    expect(opponentValues.length, "CI seed musí obsahovat soupeře").toBeGreaterThan(0);
    const publicNote = `ADMIN FINAL synthetic match ${id}`;
    const competitionEntry = `${seed.teamSeasonId}|${seed.competitionEditionId}`;
    await expect(
      page.locator(`select[name="competitionEntry"] option[value="${competitionEntry}"]`),
    ).toHaveCount(1);
    await opponentSelect.selectOption(opponentValues[0]!);
    await page.getByLabel("Tým, sezona a soutěž").selectOption(competitionEntry);
    await page.getByLabel("Výkop · místní čas").fill("2030-01-03T13:00");
    await page.getByLabel("Stav").first().selectOption("scheduled");
    await page.getByLabel("Veřejná viditelnost").first().selectOption("no");
    await page.getByLabel("Veřejná poznámka").fill(publicNote);
    await fillEvidence(page.locator("section[aria-labelledby='match-create-form-title'] form"), id);
    await page.getByRole("button", { name: "Vytvořit zápas" }).click();
    await expectSaved(page);

    const service = serviceClient();
    const match = resultData(
      await service
        .from("matches")
        .select("id, slug, status, is_public, is_archived, home_score, away_score, team_season_id")
        .eq("team_season_id", seed.teamSeasonId)
        .eq("public_note", publicNote)
        .single(),
      "Syntetický zápas se neuložil",
    );
    const slug = match.slug;
    expect(match).toMatchObject({
      status: "scheduled",
      is_public: false,
      is_archived: false,
      home_score: null,
      away_score: null,
      team_season_id: seed.teamSeasonId,
    });

    const privatePublicPage = await page.request.get(
      new URL(`/zapasy/${slug}`, page.url()).toString(),
    );
    expect(privatePublicPage.status()).toBe(404);
    await page.goto(
      `/admin/matches?archive=active&visibility=private&teamSeason=${seed.teamSeasonId}`,
    );
    const mobileListForm = formWithHiddenValue(page, "slug", slug);
    const mobileListDisclosure = mobileListForm.locator("xpath=ancestor::details[1]");
    await expect(mobileListForm).toHaveCount(1);
    await mobileListDisclosure.locator("summary").scrollIntoViewIfNeeded();
    await page.screenshot({ path: "test-results/admin-final-record-list-match-mobile-320.png" });
    await openRecordEditor(mobileListForm);
    await mobileListDisclosure.locator("summary").scrollIntoViewIfNeeded();
    await page.screenshot({
      path: "test-results/admin-final-record-list-match-editor-mobile-320.png",
    });

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(
      `/admin/matches?archive=active&visibility=private&teamSeason=${seed.teamSeasonId}`,
    );
    const desktopListForm = formWithHiddenValue(page, "slug", slug);
    const desktopListDisclosure = desktopListForm.locator("xpath=ancestor::details[1]");
    await expect(desktopListForm).toHaveCount(1);
    await desktopListDisclosure.locator("summary").scrollIntoViewIfNeeded();
    await page.screenshot({ path: "test-results/admin-final-record-list-match-desktop-1440.png" });
    await openRecordEditor(desktopListForm);
    await desktopListDisclosure.locator("summary").scrollIntoViewIfNeeded();
    await page.screenshot({
      path: "test-results/admin-final-record-list-match-editor-desktop-1440.png",
    });

    await page.setViewportSize({ width: 320, height: 844 });
    await page.goto(
      `/admin/matches?archive=active&visibility=private&teamSeason=${seed.teamSeasonId}`,
    );
    const matchForm = formWithHiddenValue(page, "slug", slug);
    await expect(matchForm).toHaveCount(1);
    await openRecordEditor(matchForm);
    await matchForm.getByLabel("Stav").selectOption("played");
    await matchForm.getByLabel("Skóre domácích").fill("2");
    await matchForm.getByLabel("Skóre hostů").fill("1");
    await matchForm.getByLabel("Veřejná viditelnost").selectOption("no");
    await fillEvidence(matchForm, id);
    await matchForm.getByRole("button", { name: "Uložit zápas" }).click();
    await expectSaved(page);
    expect(
      resultData(
        await service
          .from("matches")
          .select("status, is_public, home_score, away_score")
          .eq("slug", slug)
          .single(),
        "Výsledek syntetického zápasu se neuložil",
      ),
    ).toMatchObject({ status: "played", is_public: false, home_score: 2, away_score: 1 });

    await page.goto(
      `/admin/matches?archive=active&visibility=private&teamSeason=${seed.teamSeasonId}`,
    );
    const publicMatchForm = formWithHiddenValue(page, "slug", slug);
    await openRecordEditor(publicMatchForm);
    await publicMatchForm.getByLabel("Veřejná viditelnost").selectOption("yes");
    await fillEvidence(publicMatchForm, `${id} publish result`);
    await publicMatchForm.getByRole("button", { name: "Uložit zápas" }).click();
    await expectSaved(page);
    expect(
      resultData(
        await service
          .from("matches")
          .select("status, is_public, home_score, away_score")
          .eq("slug", slug)
          .single(),
        "Veřejné zveřejnění syntetického výsledku se neuložilo",
      ),
    ).toMatchObject({ status: "played", is_public: true, home_score: 2, away_score: 1 });
    await page.goto(`/zapasy/${slug}`);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.getByLabel("Skóre 2:1")).toBeVisible();

    await page.goto(
      `/admin/matches?archive=active&visibility=public&teamSeason=${seed.teamSeasonId}`,
    );
    const activeMatchForm = formWithHiddenValue(page, "slug", slug);
    await openRecordEditor(activeMatchForm);
    await activeMatchForm.getByRole("button", { name: "Archivovat zápas" }).click();
    await expectSaved(page);
    expect(
      resultData(
        await service.from("matches").select("is_archived").eq("slug", slug).single(),
        "Archivace syntetického zápasu se neuložila",
      ).is_archived,
    ).toBe(true);
    expect(
      (await page.request.get(new URL(`/zapasy/${slug}`, page.url()).toString())).status(),
    ).toBe(404);
    await assertMobileWidth(page);
  });

  test("první historická tabulka projde prázdným konceptem, úpravou, publikací a archivací", async ({
    page,
  }) => {
    test.setTimeout(240_000);
    expect(standingsSourceId).toBeNull();
    expect(standingsEditionId).toBe(seed.competitionEditionId);
    await signIn(page);
    await page.goto("/admin/standings?status=all");

    const createPanel = page.locator('details[aria-labelledby="standing-create-title"]');
    await createPanel.locator("summary").click();
    const createForm = createPanel.locator("form");
    await createForm.getByLabel("Soutěžní edice").selectOption(standingsEditionId!);
    await createForm.getByRole("button", { name: "Založit pracovní snapshot" }).click();
    await expectSaved(page);

    const service = serviceClient();
    const createdSnapshot = resultData(
      await service
        .from("standing_snapshots")
        .select("id, import_batch_id, is_published, is_archived")
        .eq("competition_edition_id", standingsEditionId!)
        .single(),
      "První pracovní snapshot se přes administraci neuložil",
    );
    standingsSourceId = createdSnapshot.id;
    expect(createdSnapshot).toMatchObject({ is_published: false, is_archived: false });
    const manualBatch = resultData(
      await service
        .from("data_import_batches")
        .select(
          "review_status, source_sha256, independently_verified, live_synchronized, provenance",
        )
        .eq("id", createdSnapshot.import_batch_id)
        .single(),
      "Provenience prázdného konceptu se neuložila",
    );
    expect(manualBatch).toMatchObject({
      review_status: "admin_edit",
      source_sha256: null,
      independently_verified: false,
      live_synchronized: false,
    });
    expect(manualBatch.provenance).toContain(standingsEditionId!);
    const creationAudit = resultData<Array<{ resource_type: string }>>(
      await service
        .from("audit_log")
        .select("resource_type, resource_id, metadata")
        .in("resource_id", [createdSnapshot.id, createdSnapshot.import_batch_id]),
      "Vytvoření snapshotu a provenance nemá auditní události",
    );
    expect(creationAudit.map((event) => event.resource_type)).toEqual(
      expect.arrayContaining(["data_import_batches", "standing_snapshots"]),
    );
    expect(JSON.stringify(creationAudit)).not.toContain("Ruční administrativní koncept");
    expect(
      resultData(
        await service.from("standing_entries").select("id").eq("snapshot_id", standingsSourceId),
        "Prázdný koncept nesmí obsahovat vymyšlené řádky",
      ),
    ).toHaveLength(0);

    await page.goto("/admin/standings?status=draft&snapshot=" + standingsSourceId);
    const addEntryForm = page
      .locator("form")
      .filter({ has: page.getByRole("button", { name: "Přidat řádek" }) });
    await addEntryForm.getByLabel("Účastník z crosswalku").selectOption({ index: 0 });
    for (const [label, value] of [
      ["Pozice", "1"],
      ["Zápasy", "0"],
      ["Výhry", "0"],
      ["Remízy", "0"],
      ["Prohry", "0"],
      ["Góly +", "0"],
      ["Góly −", "0"],
      ["Body", "0"],
    ]) {
      await addEntryForm.getByLabel(label).fill(value);
    }
    await fillEvidence(addEntryForm, suffix());
    await addEntryForm.getByRole("button", { name: "Přidat řádek" }).click();
    await expectSaved(page);

    const draftEntryForm = page
      .locator("form")
      .filter({ has: page.getByRole("button", { name: "Uložit řádek" }) })
      .first();
    const firstDraftId = await draftEntryForm.locator('input[name="snapshotId"]').inputValue();
    expect(firstDraftId).toMatch(/^[0-9a-f-]{36}$/iu);
    expect(firstDraftId).toBe(standingsSourceId);

    await page.goto("/admin/standings?status=draft&snapshot=" + firstDraftId);
    const selectedDraftEntryForm = page
      .locator("form")
      .filter({ has: page.getByRole("button", { name: "Uložit řádek" }) })
      .first();
    await selectedDraftEntryForm.locator('input[name="played"]').fill("1");
    await selectedDraftEntryForm.locator('input[name="drawn"]').fill("1");
    await selectedDraftEntryForm.locator('input[name="points"]').fill("1");
    await fillEvidence(selectedDraftEntryForm, suffix());
    await selectedDraftEntryForm.getByRole("button", { name: "Uložit řádek" }).click();
    await expectSaved(page);

    expect(
      resultData(
        await service
          .from("standing_entries")
          .select("points, played, won, drawn, lost, is_public")
          .eq("snapshot_id", firstDraftId)
          .single(),
        "Upravený syntetický standings řádek se neuložil",
      ),
    ).toMatchObject({
      points: 1,
      played: 1,
      won: 0,
      drawn: 1,
      lost: 0,
      is_public: true,
    });

    await page.goto("/admin/standings?status=all");
    const duplicatePanel = page.locator('details[aria-labelledby="standing-create-title"]');
    await duplicatePanel.locator("summary").click();
    const duplicateForm = duplicatePanel.locator("form");
    await duplicateForm.getByLabel("Soutěžní edice").selectOption(standingsEditionId!);
    await duplicateForm.getByRole("button", { name: "Založit pracovní snapshot" }).click();
    await expect(page.locator('p[role="alert"]')).toContainText("už existuje historie tabulek");
    await expect(duplicatePanel).toHaveAttribute("open", "");

    await page.goto(`/admin/standings?status=draft&snapshot=${firstDraftId}`);
    await page.getByRole("button", { name: "Publikovat snapshot" }).click();
    await expectSaved(page);
    expect(
      resultData(
        await service
          .from("standing_snapshots")
          .select("is_published, is_archived")
          .eq("id", firstDraftId)
          .single(),
        "Publikace prvního syntetického klonu se neuložila",
      ),
    ).toMatchObject({ is_published: true, is_archived: false });
    await page.goto("/tabulka");
    await expect(page.locator("tr").filter({ hasText: "SPARTA Sosnová A" })).toContainText("1");

    await page.goto("/admin/standings?status=published");
    const firstPublishedCard = page.locator("li").filter({
      has: page.locator(`input[name="sourceSnapshotId"][value="${firstDraftId}"]`),
    });
    await firstPublishedCard.getByRole("button", { name: "Vytvořit pracovní klon" }).click();
    await expectSaved(page);
    const secondDraftForm = page
      .locator("form")
      .filter({ has: page.getByRole("button", { name: "Uložit řádek" }) })
      .first();
    const secondDraftId = await secondDraftForm.locator('input[name="snapshotId"]').inputValue();
    expect(secondDraftId).toMatch(/^[0-9a-f-]{36}$/iu);
    expect(secondDraftId).not.toBe(firstDraftId);
    await page.goto(`/admin/standings?status=draft&snapshot=${secondDraftId}`);
    await page.getByRole("button", { name: "Publikovat snapshot" }).click();
    await expectSaved(page);
    expect(
      resultData(
        await service
          .from("standing_snapshots")
          .select("is_published, is_archived")
          .eq("id", secondDraftId)
          .single(),
        "Publikace druhého syntetického klonu se neuložila",
      ),
    ).toMatchObject({ is_published: true, is_archived: false });

    await page.goto("/admin/standings?status=all");
    const previousSnapshotCard = page.locator("li").filter({
      has: page.locator(`input[name="snapshotId"][value="${firstDraftId}"]`),
    });
    await expect(previousSnapshotCard).toHaveCount(1);
    await previousSnapshotCard.getByRole("button", { name: "Archivovat" }).click();
    await expectSaved(page);
    const archivedState = resultData(
      await service
        .from("standing_snapshots")
        .select("is_published, is_archived")
        .eq("id", firstDraftId)
        .single(),
      "Archivace staršího syntetického standings snapshotu se neuložila",
    );
    expect(archivedState).toMatchObject({ is_published: false, is_archived: true });
    const currentPublishedState = resultData(
      await service
        .from("standing_snapshots")
        .select("is_published, is_archived")
        .eq("id", secondDraftId)
        .single(),
      "Archivace staršího snapshotu nesmí skrýt aktuální publikovanou verzi",
    );
    expect(currentPublishedState).toMatchObject({ is_published: true, is_archived: false });
    await assertMobileWidth(page);
  });

  test("vedení a sezonní role projdou konceptem, aktivací a archivací", async ({ page }) => {
    await signIn(page);
    const id = suffix();
    const slug = `admin-final-synthetic-staff-${id}`;
    const name = `ADMIN FINAL synthetic vedení ${id}`;
    await page.goto(`/admin/staff?teamSeason=${seed.teamSeasonId}`);
    const createProfileForm = page.locator("section[aria-labelledby='staff-create-title'] form");
    await createProfileForm.getByLabel("Veřejné jméno").fill(name);
    await createProfileForm.getByLabel("Interní slug").fill(slug);
    await fillEvidence(createProfileForm, id);
    await createProfileForm.getByRole("button", { name: "Vytvořit koncept" }).click();
    await expectSaved(page);

    const service = serviceClient();
    const profile = resultData(
      await service
        .from("staff_members")
        .select("id, publication_status")
        .eq("slug", slug)
        .single(),
      "Syntetický profil vedení se neuložil",
    );
    expect(profile.publication_status).toBe("draft");

    await page.goto(`/admin/staff?teamSeason=${seed.teamSeasonId}&q=${encodeURIComponent(name)}`);
    const profileForm = formWithHiddenValue(page, "id", profile.id);
    await expect(profileForm).toHaveCount(1);
    await openRecordEditor(profileForm);
    await profileForm.getByLabel("Stav profilu").selectOption("published");
    await fillEvidence(profileForm, id);
    await profileForm.getByRole("button", { name: "Uložit profil" }).click();
    await expectSaved(page);
    expect(
      resultData(
        await service
          .from("staff_members")
          .select("publication_status")
          .eq("id", profile.id)
          .single(),
        "Publikace syntetického profilu vedení se neuložila",
      ).publication_status,
    ).toBe("published");

    await page.goto(`/admin/staff?teamSeason=${seed.teamSeasonId}`);
    const createMembershipForm = page.locator(
      "section[aria-labelledby='staff-membership-create-title'] form",
    );
    await createMembershipForm.getByLabel("Osoba").selectOption({ label: `${name} · ${slug}` });
    await createMembershipForm.getByLabel("Role").selectOption("team_manager");
    await fillEvidence(createMembershipForm, id);
    await createMembershipForm.getByRole("button", { name: "Vytvořit skrytou roli" }).click();
    await expectSaved(page);

    const membership = resultData(
      await service
        .from("team_staff_memberships")
        .select("id, status, role_key")
        .eq("staff_member_id", profile.id)
        .eq("team_season_id", seed.teamSeasonId)
        .eq("role_key", "team_manager")
        .single(),
      "Syntetická sezonní role se neuložila",
    );
    expect(membership).toMatchObject({ status: "inactive", role_key: "team_manager" });

    await page.goto(
      `/admin/staff?teamSeason=${seed.teamSeasonId}&memberQ=${encodeURIComponent(name)}&memberStatus=all`,
    );
    const membershipForm = formWithHiddenValue(page, "id", membership.id);
    await expect(membershipForm).toHaveCount(1);
    await openRecordEditor(membershipForm);
    await membershipForm.getByLabel("Veřejná viditelnost").selectOption("active");
    await fillEvidence(membershipForm, id);
    await membershipForm.getByRole("button", { name: "Uložit roli" }).click();
    await expectSaved(page);
    expect(
      resultData(
        await service
          .from("team_staff_memberships")
          .select("status")
          .eq("id", membership.id)
          .single(),
        "Aktivace syntetické sezonní role se neuložila",
      ).status,
    ).toBe("active");
    await page.goto("/tymy/a-tym");
    await expect(page.getByText(name, { exact: true })).toBeVisible();

    await page.goto(
      `/admin/staff?teamSeason=${seed.teamSeasonId}&memberQ=${encodeURIComponent(name)}&memberStatus=all`,
    );
    const activeMembershipForm = formWithHiddenValue(page, "id", membership.id);
    await openRecordEditor(activeMembershipForm);
    await activeMembershipForm.getByLabel("Veřejná viditelnost").selectOption("inactive");
    await fillEvidence(activeMembershipForm, id);
    await activeMembershipForm.getByRole("button", { name: "Uložit roli" }).click();
    await expectSaved(page);
    expect(
      resultData(
        await service
          .from("team_staff_memberships")
          .select("status")
          .eq("id", membership.id)
          .single(),
        "Archivace syntetické sezonní role se neuložila",
      ).status,
    ).toBe("inactive");
    await page.goto("/tymy/a-tym");
    await expect(page.getByText(name, { exact: true })).toHaveCount(0);

    await page.goto(`/admin/staff?teamSeason=${seed.teamSeasonId}&q=${encodeURIComponent(name)}`);
    const updatedProfileForm = formWithHiddenValue(page, "id", profile.id);
    await openRecordEditor(updatedProfileForm);
    await updatedProfileForm.getByLabel("Stav profilu").selectOption("archived");
    await fillEvidence(updatedProfileForm, id);
    await updatedProfileForm.getByRole("button", { name: "Uložit profil" }).click();
    await expectSaved(page);
    expect(
      resultData(
        await service
          .from("staff_members")
          .select("publication_status")
          .eq("id", profile.id)
          .single(),
        "Archivace syntetického profilu vedení se neuložila",
      ).publication_status,
    ).toBe("archived");
    await assertMobileWidth(page);
  });

  test("kontaktní nastavení se uloží na web a obnoví syntetický baseline", async ({ page }) => {
    await signIn(page);
    const service = serviceClient();
    const settings = resultData(
      await service.from("site_settings").select("contact").eq("singleton", true).single(),
      "CI seed chybí singleton kontaktního nastavení",
    );
    const contact = settings.contact as Record<string, unknown>;
    const original = {
      addressLine: typeof contact.addressLine === "string" ? contact.addressLine : "",
      postalCode: typeof contact.postalCode === "string" ? contact.postalCode : "",
      city: typeof contact.city === "string" ? contact.city : "",
      email: typeof contact.email === "string" ? contact.email : "",
      phone: typeof contact.phone === "string" ? contact.phone : "",
    };
    expect(
      original,
      "Kontaktní CI seed musí být prázdný; test odmítá přepisovat jiné nebo klubové kontakty",
    ).toEqual({ addressLine: "", postalCode: "", city: "", email: "", phone: "" });

    const id = suffix();
    const synthetic = {
      addressLine: `Testovací ulice ${id} 1`,
      postalCode: "470 01",
      city: `ADMIN FINAL E2E ${id}`,
      email: `admin-final-${id}@example.invalid`,
      phone: "+420 123 456 789",
    };
    const saveContacts = async (values: typeof original, reference: string) => {
      await page.goto("/admin/settings");
      const form = page.locator("section[aria-labelledby='public-contact-title'] form");
      await form.getByLabel("Ulice a číslo popisné").fill(values.addressLine);
      await form.getByLabel("PSČ").fill(values.postalCode);
      await form.getByLabel("Obec").fill(values.city);
      await form.getByLabel("Kontaktní e-mail").fill(values.email);
      await form.getByLabel("Telefon").fill(values.phone);
      await fillEvidence(form, reference);
      await form.getByRole("button", { name: "Uložit kontakty" }).click();
      await expectSaved(page);
    };

    try {
      await page.goto("/admin/settings");
      const contactForm = page.locator("section[aria-labelledby='public-contact-title'] form");
      await contactForm.getByLabel("Zdroj potvrzení").fill(`ADMIN FINAL synthetic E2E ${id}`);
      await contactForm.getByLabel("Kontaktní e-mail").fill("neplatny-email");
      await contactForm.evaluate((form: HTMLFormElement) => {
        form.noValidate = true;
      });
      await contactForm.getByRole("button", { name: "Uložit kontakty" }).click();
      await expect(page).toHaveURL(/\/admin\/settings\?error=invalid/u);
      await expect(
        page.getByText("Zkontrolujte zadané hodnoty a zkuste to znovu.", { exact: true }),
      ).toBeVisible();

      await saveContacts(synthetic, id);
      const stored = resultData(
        await service.from("site_settings").select("contact").eq("singleton", true).single(),
        "Syntetické kontaktní nastavení se neuložilo",
      ).contact as Record<string, unknown>;
      expect(stored).toMatchObject(synthetic);
      await page.goto("/kontakt");
      await expect(page.getByRole("region", { name: "Adresa" })).toContainText(
        `${synthetic.postalCode} ${synthetic.city}`,
      );
      await expect(page.getByRole("link", { name: synthetic.email })).toHaveAttribute(
        "href",
        `mailto:${synthetic.email}`,
      );
      await expect(page.getByRole("link", { name: synthetic.phone })).toHaveAttribute(
        "href",
        "tel:+420123456789",
      );
    } finally {
      await saveContacts(original, `${id} restore`);
    }

    const restored = resultData(
      await service.from("site_settings").select("contact").eq("singleton", true).single(),
      "Obnovené kontaktní nastavení se nepodařilo načíst",
    ).contact as Record<string, unknown>;
    expect(restored).toMatchObject({
      addressLine: null,
      postalCode: null,
      city: null,
      email: null,
      phone: null,
    });
    await assertMobileWidth(page);
  });
});
