import { randomUUID } from "node:crypto";

import { expect, test, type Page } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";
import sharp from "sharp";

import { requireLocalSupabaseTestTarget } from "@/tests/helpers/supabase-test-target";

const adminEmail = process.env.ADMIN_FINAL_E2E_ADMIN_EMAIL;
const adminPassword = process.env.ADMIN_FINAL_E2E_ADMIN_PASSWORD;
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const secretKey = process.env.SUPABASE_SECRET_KEY;
const publicKey =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

function serviceClient() {
  if (!supabaseUrl || !secretKey) throw new Error("Chybí izolovaný Supabase test client.");
  return createClient(supabaseUrl, secretKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}

function anonymousClient() {
  if (!supabaseUrl || !publicKey) throw new Error("Chybí izolovaný anon test client.");
  return createClient(supabaseUrl, publicKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}

async function signIn(page: Page) {
  await page.goto("/admin/login");
  await page.getByLabel("E-mail").fill(adminEmail ?? "");
  await page.getByLabel("Heslo").fill(adminPassword ?? "");
  await page.getByRole("button", { name: "Přihlásit se" }).click();
  await expect(page).toHaveURL(/\/admin$/u);
  const sessionCookies = (await page.context().cookies()).filter((cookie) =>
    /^sb-.+-auth-token(?:\.\d+)?$/u.test(cookie.name),
  );
  expect(sessionCookies.length).toBeGreaterThan(0);
  expect(sessionCookies.every((cookie) => cookie.httpOnly && cookie.sameSite === "Lax")).toBe(true);
}

async function syntheticPng(width: number, height: number) {
  return sharp({
    create: {
      width,
      height,
      channels: 3,
      background: { r: 39, g: 34, b: 19 },
    },
  })
    .png()
    .toBuffer();
}

function runtimeAvailable() {
  if (!adminEmail || !adminPassword || !secretKey || !publicKey) return false;
  return requireLocalSupabaseTestTarget(supabaseUrl, publicKey);
}

function resultData<T>(
  result: Readonly<{ data: T | null; error: Readonly<{ message: string }> | null }>,
  label: string,
) {
  if (result.error || result.data === null) {
    throw new Error(`${label}: ${result.error?.message ?? "chybí data"}`);
  }
  return result.data;
}

async function expectStatusMessage(page: Page, message: string) {
  await expect(page.getByRole("status").filter({ hasText: message })).toBeVisible();
}

test("ADMIN FINAL: mobile homepage media draft, publish, archive and restore reaches public web", async ({
  page,
}) => {
  test.setTimeout(300_000);
  test.skip(process.env.CI !== "true", "E2E mutace se spouštějí pouze v izolovaném CI.");
  expect(runtimeAvailable(), "CI musí předat loopback Supabase/Auth/Storage fixture.").toBe(true);
  await page.setViewportSize({ width: 390, height: 844 });
  await signIn(page);
  await page.goto("/admin/homepage");

  const suffix = randomUUID().slice(0, 8);
  const firstTitle = `ADMIN FINAL ${suffix} · první verze`;
  const secondTitle = `ADMIN FINAL ${suffix} · druhá verze`;
  const desktopPanel = page.getByRole("region", { name: "Desktop hero" });
  const mobilePanel = page.getByRole("region", { name: "Mobil hero" });
  const uploadHero = async (
    panel: typeof desktopPanel,
    target: "desktop" | "mobile",
    bytes: Buffer,
  ) => {
    await panel.getByLabel("Soubor JPEG, PNG nebo WebP").setInputFiles({
      name: `admin-final-${suffix}-${target}.png`,
      mimeType: "image/png",
      buffer: bytes,
    });
    await panel.getByLabel("Alternativní text").fill(`Syntetický hero ${target} ${suffix}`);
    await panel.getByLabel("Zdroj a provenience").fill(`Izolovaný E2E ${suffix}`);
    await panel.getByLabel("Držitel práv").fill("Syntetický test, bez veřejného použití");
    await panel.getByLabel("Potvrzuji, že klub má právo toto médium zveřejnit.").check();
    const responsePromise = page.waitForResponse(
      (response) =>
        response.url().endsWith("/api/admin/media/upload") &&
        response.request().method() === "POST",
    );
    await panel.getByRole("button", { name: "Nahrát do konceptu" }).click();
    const response = await responsePromise;
    expect(response.status(), `upload ${target}`).toBe(201);
    const payload = (await response.json()) as { asset: { id: string }; status: string };
    expect(payload.status).toBe("ready");
    return payload.asset.id;
  };

  // A PNG signature with an invalid body must fail decoding before it can enter Storage.
  await desktopPanel.getByLabel("Soubor JPEG, PNG nebo WebP").setInputFiles({
    name: `admin-final-${suffix}-invalid.png`,
    mimeType: "image/png",
    buffer: Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
  });
  await desktopPanel.getByLabel("Alternativní text").fill("Neplatný syntetický soubor");
  await desktopPanel.getByLabel("Zdroj a provenience").fill(`Izolovaný E2E ${suffix}`);
  await desktopPanel.getByLabel("Držitel práv").fill("Syntetický test");
  await desktopPanel.getByLabel("Potvrzuji, že klub má právo toto médium zveřejnit.").check();
  const rejectedUploadPromise = page.waitForResponse(
    (response) =>
      response.url().endsWith("/api/admin/media/upload") && response.request().method() === "POST",
  );
  await desktopPanel.getByRole("button", { name: "Nahrát do konceptu" }).click();
  const rejectedUpload = await rejectedUploadPromise;
  const rejectedUploadHeaders = await rejectedUpload.request().allHeaders();
  expect(
    rejectedUpload.status(),
    `neplatný soubor: request=${new URL(rejectedUpload.url()).origin}, ` +
      `page=${new URL(page.url()).origin}, origin=${rejectedUploadHeaders.origin ?? "<missing>"}, ` +
      `fetch-site=${rejectedUploadHeaders["sec-fetch-site"] ?? "<missing>"}`,
  ).toBe(400);
  await expect(desktopPanel.getByRole("alert")).toBeVisible();

  const desktopId = await uploadHero(desktopPanel, "desktop", await syntheticPng(1280, 560));
  const mobileId = await uploadHero(mobilePanel, "mobile", await syntheticPng(640, 800));
  const service = serviceClient();
  const anonymous = anonymousClient();
  const desktopAsset = await service
    .from("media_assets")
    .select("id, object_path, original_object_path, bucket_id, rights_status")
    .eq("id", desktopId)
    .single();
  const desktopAssetData = resultData(desktopAsset, "Desktop média nebyla uložena");
  expect(desktopAssetData.rights_status).toBe("approved");
  expect(desktopAssetData.bucket_id).toBe("club-public");

  const unpublishedPublicResponse = await page.request.get(
    new URL(`/api/media/public/${desktopId}`, page.url()).toString(),
  );
  expect(unpublishedPublicResponse.status()).toBe(404);
  expect(unpublishedPublicResponse.headers()["cache-control"]).toContain("no-store");
  const unpublishedStorageResponse = await anonymous.storage
    .from("club-public")
    .download(desktopAssetData.object_path);
  expect(unpublishedStorageResponse.error).not.toBeNull();
  const originalStorageResponse = await anonymous.storage
    .from("club-originals")
    .download(desktopAssetData.original_object_path);
  expect(originalStorageResponse.error).not.toBeNull();

  await page.getByLabel("Hlavní titulek").fill(firstTitle);
  await page.getByLabel("Úvodní text").fill(`Bezpečné syntetické ověření ${suffix}.`);
  await page.getByRole("button", { name: "Vytvořit koncept" }).click();
  await expectStatusMessage(page, "Koncept homepage byl uložen.");
  const draftId = await service
    .from("homepage_versions")
    .select("id, desktop_media_id, mobile_media_id, version_status")
    .eq("title", firstTitle)
    .single();
  const draft = resultData(draftId, "Koncept homepage nebyl uložen");
  expect(draft.version_status).toBe("draft");
  expect(draft.desktop_media_id).toBe(desktopId);
  expect(draft.mobile_media_id).toBe(mobileId);

  const desktopPreview = page.locator('iframe[title="Náhled desktopové homepage"]');
  await desktopPreview.scrollIntoViewIfNeeded();
  await expect(
    page.frameLocator('iframe[title="Náhled desktopové homepage"]').getByRole("heading", {
      level: 1,
      name: firstTitle,
    }),
  ).toBeVisible({ timeout: 15_000 });
  const mobilePreview = page.locator('iframe[title="Náhled mobilní homepage"]');
  await mobilePreview.scrollIntoViewIfNeeded();
  await expect(
    page.frameLocator('iframe[title="Náhled mobilní homepage"]').getByRole("heading", {
      level: 1,
      name: firstTitle,
    }),
  ).toBeVisible({ timeout: 15_000 });
  const previewWidths = await Promise.all(
    page.frames().map(async (frame) => {
      if (!frame.url().includes("/admin/homepage/preview")) return null;
      return frame.evaluate(() => document.documentElement.clientWidth);
    }),
  );
  expect(previewWidths).toContain(1280);
  expect(previewWidths).toContain(390);

  await page.getByLabel("Potvrzuji atomické zveřejnění této verze na homepage.").check();
  await page.getByRole("button", { name: "Publikovat koncept" }).click();
  await expectStatusMessage(page, "Nová verze homepage byla atomicky publikována.");
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1, name: firstTitle })).toBeVisible();
  const publicPicture = page.locator("main picture");
  await expect(publicPicture.locator("source")).toHaveAttribute("srcset", new RegExp(mobileId));
  await expect(publicPicture.locator("img")).toHaveAttribute("src", new RegExp(desktopId));
  const publishedMediaResponse = await page.request.get(
    new URL(`/api/media/public/${mobileId}`, page.url()).toString(),
  );
  expect(publishedMediaResponse.status()).toBe(200);
  expect(publishedMediaResponse.headers()["cache-control"]).toContain("no-store");
  expect(publishedMediaResponse.headers()["cdn-cache-control"]).toBe("no-store");
  expect(publishedMediaResponse.headers()["vercel-cdn-cache-control"]).toBe("no-store");
  expect(
    (await anonymous.storage.from("club-public").download(desktopAssetData.object_path)).error,
  ).not.toBeNull();
  const previousPublicUrl = new URL(
    `/storage/v1/object/public/club-public/${desktopAssetData.object_path
      .split("/")
      .map(encodeURIComponent)
      .join("/")}`,
    supabaseUrl!,
  );
  const directPublicResponse = await page.request.get(previousPublicUrl.toString());
  expect(directPublicResponse.ok()).toBe(false);
  const firstVersion = await service
    .from("homepage_versions")
    .select("id, version_status")
    .eq("title", firstTitle)
    .single();
  const firstVersionData = resultData(firstVersion, "První homepage nebyla publikována");
  expect(firstVersionData.version_status).toBe("published");
  const firstAudit = await service
    .from("audit_log")
    .select("action, metadata")
    .eq("resource_type", "homepage_versions")
    .eq("resource_id", firstVersionData.id);
  const firstAuditData = resultData(firstAudit, "Chybí audit konceptu homepage");
  expect(firstAuditData.length).toBeGreaterThan(0);
  expect(JSON.stringify(firstAuditData)).not.toContain(firstTitle);

  await page.goto("/admin/homepage");
  await page.getByLabel("Hlavní titulek").fill(secondTitle);
  await page.getByLabel("Úvodní text").fill(`Druhá bezpečná verze ${suffix}.`);
  await page.getByRole("button", { name: "Vytvořit koncept" }).click();
  await expectStatusMessage(page, "Koncept homepage byl uložen.");
  await page.getByLabel("Potvrzuji atomické zveřejnění této verze na homepage.").check();
  await page.getByRole("button", { name: "Publikovat koncept" }).click();
  await expectStatusMessage(page, "Nová verze homepage byla atomicky publikována.");
  const archivedVersion = await service
    .from("homepage_versions")
    .select("id, version_status")
    .eq("id", firstVersionData.id)
    .single();
  const archivedVersionData = resultData(archivedVersion, "Historická homepage chybí");
  expect(archivedVersionData.version_status).toBe("archived");

  const auditTrail = await service
    .from("audit_log")
    .select("action, metadata")
    .eq("resource_type", "homepage_versions")
    .eq("resource_id", firstVersionData.id);
  const auditTrailData = resultData(auditTrail, "Chybí audit archivace homepage");
  expect(auditTrailData.some((row) => row.action === "archive")).toBe(true);

  await page
    .getByRole("listitem")
    .filter({ hasText: firstTitle })
    .getByLabel("Potvrzuji návrat jako nový koncept.")
    .check();
  await page
    .getByRole("listitem")
    .filter({ hasText: firstTitle })
    .getByRole("button", { name: "Obnovit jako nový koncept" })
    .click();
  await expectStatusMessage(page, "Historická verze byla zkopírována do nového konceptu.");
  const restored = await service
    .from("homepage_versions")
    .select("id, title, version_status, restored_from_id")
    .eq("restored_from_id", firstVersionData.id)
    .single();
  const restoredData = resultData(restored, "Obnovený koncept nebyl vytvořen");
  expect(restoredData.title).toBe(firstTitle);
  expect(restoredData.version_status).toBe("draft");
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(
    true,
  );
});

test("ADMIN FINAL: session cookie is HttpOnly and local logout clears it", async ({ page }) => {
  test.skip(process.env.CI !== "true", "E2E Auth běží jen proti izolovanému CI Supabase.");
  expect(runtimeAvailable(), "CI musí předat loopback Supabase/Auth fixture.").toBe(true);
  await signIn(page);
  await page.getByRole("button", { name: "Odhlásit se" }).click();
  await expect(page).toHaveURL(/\/admin\/login$/u);
  const sessionCookies = (await page.context().cookies()).filter((cookie) =>
    /^sb-.+-auth-token(?:\.\d+)?$/u.test(cookie.name),
  );
  expect(sessionCookies).toHaveLength(0);
});

test("ADMIN FINAL: unverified media stays private and can be archived on mobile", async ({
  page,
}) => {
  test.setTimeout(180_000);
  test.skip(process.env.CI !== "true", "E2E mutace se spouštějí pouze v izolovaném CI.");
  expect(runtimeAvailable(), "CI musí předat loopback Supabase/Auth/Storage fixture.").toBe(true);
  await page.setViewportSize({ width: 390, height: 844 });
  await signIn(page);
  await page.goto("/admin/media");

  const suffix = randomUUID().slice(0, 8);
  const altText = `ADMIN FINAL soukromé médium ${suffix}`;
  const uploadForm = page.getByRole("region", { name: "Nahrát hotový obrázek" });
  await uploadForm.getByLabel("Cíl obrázku").selectOption("player_photo");
  await uploadForm.getByLabel("Soubor", { exact: true }).setInputFiles({
    name: `admin-final-${suffix}.png`,
    mimeType: "image/png",
    buffer: await syntheticPng(320, 320),
  });
  await uploadForm.getByLabel("Alternativní text").fill(altText);
  await uploadForm.getByLabel("Zdroj nebo provenience").fill(`Izolovaný E2E ${suffix}`);
  const uploadResponsePromise = page.waitForResponse(
    (response) =>
      response.url().endsWith("/api/admin/media/upload") && response.request().method() === "POST",
  );
  await uploadForm.getByRole("button", { name: "Nahrát do knihovny" }).click();
  const uploadResponse = await uploadResponsePromise;
  expect(uploadResponse.status()).toBe(201);
  const payload = (await uploadResponse.json()) as { asset: { id: string }; status: string };
  expect(payload.status).toBe("ready");
  await expect(page.getByText("Médium bylo uloženo do knihovny.")).toBeVisible();
  await page.reload();

  const service = serviceClient();
  const anonymous = anonymousClient();
  const storedAsset = await service
    .from("media_assets")
    .select("id, object_path, original_object_path, rights_status, status")
    .eq("id", payload.asset.id)
    .single();
  const storedAssetData = resultData(storedAsset, "Neověřené médium nebylo uloženo");
  expect(storedAssetData.rights_status).toBe("unknown");
  expect(storedAssetData.status).toBe("active");
  const publicAssetResponse = await page.request.get(
    new URL(`/api/media/public/${payload.asset.id}`, page.url()).toString(),
  );
  expect(publicAssetResponse.status()).toBe(404);
  expect(publicAssetResponse.headers()["cache-control"]).toContain("no-store");
  expect(
    (await anonymous.storage.from("club-public").download(storedAssetData.object_path)).error,
  ).not.toBeNull();
  expect(
    (await anonymous.storage.from("club-originals").download(storedAssetData.original_object_path))
      .error,
  ).not.toBeNull();

  const assetCard = page.locator("article").filter({
    has: page.getByRole("img", { name: altText }),
  });
  await expect(assetCard).toHaveCount(1);
  const archiveConfirmation = assetCard.getByLabel("Potvrzuji archivaci nepoužívaného média.");
  await expect(archiveConfirmation).toBeEnabled();
  await archiveConfirmation.check();
  await assetCard.getByRole("button", { name: "Archivovat médium" }).click();
  await expectStatusMessage(page, "Médium bylo archivováno. Soubory zůstávají zachovány.");
  const archivedAsset = await service
    .from("media_assets")
    .select("status")
    .eq("id", payload.asset.id)
    .single();
  const archivedAssetData = resultData(archivedAsset, "Archivované médium chybí");
  expect(archivedAssetData.status).toBe("archived");
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(
    true,
  );
});

test("ADMIN FINAL: super admin invite, role and deactivate/reactivate workflows are audited", async ({
  page,
}) => {
  test.setTimeout(240_000);
  test.skip(process.env.CI !== "true", "E2E mutace se spouštějí pouze v izolovaném CI.");
  expect(runtimeAvailable(), "CI musí předat loopback Supabase/Auth/Storage fixture.").toBe(true);
  await page.setViewportSize({ width: 390, height: 844 });
  await signIn(page);
  await page.setViewportSize({ width: 320, height: 844 });
  await page.goto("/admin/users");

  const suffix = randomUUID().slice(0, 8);
  const inviteEmail = `admin-final-${suffix}@example.invalid`;
  const service = serviceClient();
  let invitedUserId: string | null = null;
  try {
    await page.getByLabel("E-mailová adresa").fill(inviteEmail);
    await page.getByLabel("Počáteční role").selectOption("content_admin");
    await page.getByRole("button", { name: "Odeslat pozvánku" }).click();
    await expectStatusMessage(page, "Pozvánka byla odeslána");

    const { data: invitedUsers, error: inviteLookupError } = await service.auth.admin.listUsers({
      page: 1,
      perPage: 1000,
    });
    if (inviteLookupError) throw inviteLookupError;
    invitedUserId = invitedUsers.users.find((user) => user.email === inviteEmail)?.id ?? null;
    expect(invitedUserId).toBeTruthy();
    if (!invitedUserId) throw new Error("Pozvaný Auth účet nebyl nalezen.");
    const userId = invitedUserId;
    const accountCard = page.locator("article").filter({ hasText: inviteEmail });
    await expect(accountCard).toHaveCount(1);

    const invitedAssignments = await service
      .from("user_roles")
      .select("role_id")
      .eq("user_id", userId);
    const invitedAssignmentsData = resultData(invitedAssignments, "Pozvaný účet nemá role");
    const roleIds = invitedAssignmentsData.map((assignment) => assignment.role_id);
    const assignedRoles = await service.from("roles").select("key").in("id", roleIds);
    const assignedRolesData = resultData(assignedRoles, "Role pozvaného účtu chybí");
    expect(assignedRolesData.map((role) => role.key)).toContain("content_admin");

    const inviteWorkflow = await service
      .from("admin_external_workflows")
      .select("id, operation_type, state")
      .eq("operation_type", "auth_invite")
      .eq("entity_id", userId)
      .single();
    const inviteWorkflowData = resultData(inviteWorkflow, "Pozvánka nemá auditovaný workflow");
    expect(inviteWorkflowData.state).toBe("completed");
    const inviteAudit = await service
      .from("audit_log")
      .select("metadata")
      .eq("resource_type", "admin_external_workflows")
      .eq("resource_id", inviteWorkflowData.id);
    const inviteAuditData = resultData(inviteAudit, "Chybí audit pozvánky");
    expect(JSON.stringify(inviteAuditData)).not.toContain(inviteEmail);

    await page.goto(`/admin/users?q=${encodeURIComponent(inviteEmail)}`);
    const filteredAccount = page.locator("article").filter({ hasText: inviteEmail });
    await filteredAccount.getByLabel("Přiřadit existující roli").selectOption("sports_admin");
    await filteredAccount.getByRole("button", { name: "Přiřadit roli" }).click();
    await expectStatusMessage(page, "Role byla změněna");
    await expect(
      page.getByRole("button", { name: "Odebrat roli Sportovní administrátor" }),
    ).toBeVisible();
    await page.getByRole("button", { name: "Odebrat roli Sportovní administrátor" }).click();
    await expectStatusMessage(page, "Role byla změněna");

    const accountBeforeDeactivation = page.locator("article").filter({ hasText: inviteEmail });
    const deactivateSummary = accountBeforeDeactivation.locator("summary", {
      hasText: "Deaktivovat účet",
    });
    const deactivateDisclosure = deactivateSummary.locator("xpath=ancestor::details[1]");
    await deactivateSummary.focus();
    await page.keyboard.press("Enter");
    await expect(deactivateDisclosure).toHaveAttribute("open", "");
    await expect(deactivateSummary).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(deactivateDisclosure).not.toHaveAttribute("open", "");
    await expect(deactivateSummary).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(deactivateDisclosure).toHaveAttribute("open", "");
    await expect(deactivateSummary).toBeFocused();
    const deactivateConfirmation = accountBeforeDeactivation.getByLabel(
      "Pro potvrzení napište DEAKTIVOVAT",
    );
    await deactivateConfirmation.fill("DEAKTIVOVAT");
    await expect(deactivateConfirmation).toBeVisible();
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
    ).toBe(true);
    await page.screenshot({
      fullPage: true,
      path: "test-results/admin-final-record-list-account-deactivation-confirm-320.png",
    });
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.screenshot({
      fullPage: true,
      path: "test-results/admin-final-record-list-account-deactivation-confirm-1440.png",
    });
    await page.setViewportSize({ width: 320, height: 844 });
    await accountBeforeDeactivation.getByRole("button", { name: "Deaktivovat účet" }).click();
    await expectStatusMessage(page, "Aplikační profil a Auth stav byly změněny");

    const profileAfterDeactivation = await service
      .from("profiles")
      .select("is_active")
      .eq("id", userId)
      .single();
    const profileAfterDeactivationData = resultData(
      profileAfterDeactivation,
      "Profil účtu nebyl deaktivován",
    );
    expect(profileAfterDeactivationData.is_active).toBe(false);
    const authAfterDeactivation = await service.auth.admin.getUserById(userId);
    if (authAfterDeactivation.error || !authAfterDeactivation.data.user) {
      throw authAfterDeactivation.error ?? new Error("Auth účet po deaktivaci chybí.");
    }
    expect(Boolean(authAfterDeactivation.data.user.banned_until)).toBe(true);
    const deactivateWorkflow = await service
      .from("admin_external_workflows")
      .select("state")
      .eq("operation_type", "auth_deactivate")
      .eq("entity_id", userId)
      .single();
    const deactivateWorkflowData = resultData(deactivateWorkflow, "Deaktivace nemá workflow");
    expect(deactivateWorkflowData.state).toBe("completed");

    const deactivatedAccount = page.locator("article").filter({ hasText: inviteEmail });
    await deactivatedAccount.getByRole("button", { name: "Znovu aktivovat účet" }).click();
    await expectStatusMessage(page, "Aplikační profil a Auth stav byly změněny");
    // Both operations use the same notice. Wait for this activation workflow so
    // the profile read cannot race the previous deactivation status message.
    await expect
      .poll(async () => {
        const workflow = await service
          .from("admin_external_workflows")
          .select("state")
          .eq("operation_type", "auth_activate")
          .eq("entity_id", userId)
          .maybeSingle();
        if (workflow.error) return `error:${workflow.error.code}`;
        return workflow.data?.state ?? "missing";
      })
      .toBe("completed");
    const profileAfterReactivation = await service
      .from("profiles")
      .select("is_active")
      .eq("id", userId)
      .single();
    const profileAfterReactivationData = resultData(
      profileAfterReactivation,
      "Profil účtu nebyl reaktivován",
    );
    expect(profileAfterReactivationData.is_active).toBe(true);
    const authAfterReactivation = await service.auth.admin.getUserById(userId);
    if (authAfterReactivation.error || !authAfterReactivation.data.user) {
      throw authAfterReactivation.error ?? new Error("Auth účet po reaktivaci chybí.");
    }
    expect(authAfterReactivation.data.user.banned_until).toBeFalsy();
    const activateWorkflow = await service
      .from("admin_external_workflows")
      .select("state")
      .eq("operation_type", "auth_activate")
      .eq("entity_id", userId)
      .single();
    const activateWorkflowData = resultData(activateWorkflow, "Reaktivace nemá workflow");
    expect(activateWorkflowData.state).toBe("completed");
    await expect(page.locator("article").filter({ hasText: inviteEmail })).toContainText(
      "Profil aplikace: aktivní",
    );
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
    ).toBe(true);
  } finally {
    if (invitedUserId) await service.auth.admin.deleteUser(invitedUserId);
  }
});
