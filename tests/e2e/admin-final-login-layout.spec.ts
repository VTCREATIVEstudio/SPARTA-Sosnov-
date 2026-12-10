import { expect, test } from "@playwright/test";

const viewports = [
  { height: 844, width: 320 },
  { height: 844, width: 390 },
  { height: 1024, width: 768 },
  { height: 900, width: 1024 },
  { height: 900, width: 1440 },
] as const;

test("ADMIN FINAL: login keeps the approved brand panel and responsive form", async ({
  page,
}, testInfo) => {
  for (const viewport of viewports) {
    await page.setViewportSize(viewport);
    await page.goto("/admin/login", { waitUntil: "domcontentloaded" });

    const brandPanel = page.getByRole("complementary", { name: "SPARTA Sosnová" });
    const loginPanel = page.getByRole("region", { name: "Přihlášení do klubu" });
    const brandMessage = brandPanel.getByText("Váš klub. Váš obsah.", { exact: true });

    await expect(brandPanel).toBeVisible();
    await expect(brandMessage).toBeVisible();
    await expect(brandPanel.getByRole("heading")).toHaveCount(0);
    await expect(loginPanel).toBeVisible();
    await expect(
      page.getByRole("heading", { level: 1, name: "Přihlášení do klubu" }),
    ).toBeVisible();
    await expect(loginPanel.getByLabel("E-mail")).toBeVisible();
    await expect(loginPanel.getByLabel("Heslo")).toBeVisible();
    await expect(loginPanel.getByRole("button", { name: "Přihlásit se" })).toBeVisible();
    const brandMessageFontSize = Number.parseFloat(
      await brandMessage.evaluate((element) => getComputedStyle(element).fontSize),
    );
    expect(brandMessageFontSize).toBeGreaterThanOrEqual(viewport.width <= 640 ? 36 : 44);

    const layout = await page.evaluate(() => {
      const brand = document.querySelector<HTMLElement>("aside");
      const login = document.querySelector<HTMLElement>(
        'section[aria-labelledby="admin-login-title"]',
      );
      if (!brand || !login) throw new Error("Login panels are missing");
      const brandBox = brand.getBoundingClientRect();
      const loginBox = login.getBoundingClientRect();
      return {
        brandBottom: brandBox.bottom,
        brandRight: brandBox.right,
        documentWidth: document.documentElement.scrollWidth,
        loginLeft: loginBox.left,
        loginTop: loginBox.top,
        viewportWidth: window.innerWidth,
      };
    });

    expect(layout.documentWidth).toBeLessThanOrEqual(layout.viewportWidth);
    if (viewport.width <= 640) {
      expect(layout.loginTop).toBeGreaterThanOrEqual(layout.brandBottom - 1);
    } else {
      expect(layout.loginLeft).toBeGreaterThanOrEqual(layout.brandRight - 1);
    }

    await page.screenshot({
      fullPage: true,
      path: testInfo.outputPath(`admin-login-${viewport.width}.png`),
    });
  }

  const email = page.getByLabel("E-mail");
  const password = page.getByLabel("Heslo");
  const submit = page.getByRole("button", { name: "Přihlásit se" });
  await page.keyboard.press("Tab");
  await expect(email).toBeFocused();
  await expect
    .poll(() => email.evaluate((element) => getComputedStyle(element).outlineWidth))
    .not.toBe("0px");
  await page.keyboard.press("Tab");
  await expect(password).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(submit).toBeFocused();
});
