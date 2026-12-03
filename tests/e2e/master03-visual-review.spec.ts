import { mkdir, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import path from "node:path";

import { expect, test } from "@playwright/test";

const require = createRequire(path.join(process.cwd(), "package.json"));
const axeScriptPath = require.resolve("axe-core/axe.min.js");
const screenshotsEnabled = process.env.MASTER03_CAPTURE_SCREENSHOTS === "true";
const adminEmail = process.env.MASTER02_E2E_ADMIN_EMAIL;
const adminPassword = process.env.MASTER02_E2E_ADMIN_PASSWORD;

const viewports = [
  { height: 844, name: "mobile-390", width: 390 },
  { height: 1024, name: "tablet-768", width: 768 },
  { height: 900, name: "desktop-1440", width: 1440 },
] as const;

const publicRoutes = [
  "/",
  "/klub",
  "/tymy",
  "/tymy/a-tym",
  "/hraci",
  "/hraci/pavel-bily",
  "/zapasy",
  "/zapasy/2026-27-kolo-2",
  "/zapasy/archiv",
  "/partneri",
  "/kontakt",
  "/tabulka",
  "/statistiky",
  "/novinky",
  "/galerie",
  "/robots.txt",
  "/sitemap.xml",
] as const;

const invalidRoutes = [
  "/hraci/master03-neexistujici",
  "/tymy/master03-neexistujici",
  "/zapasy/master03-neexistujici",
  "/novinky/master03-neexistujici",
  "/galerie/master03-neexistujici",
] as const;
const optionalDetailRoutes = new Set(["/hraci/pavel-bily", "/zapasy/2026-27-kolo-2"]);

test("public detail routes return 404 for unknown slugs", async ({ page }) => {
  test.setTimeout(60_000);
  test.skip(
    !process.env.NEXT_PUBLIC_SUPABASE_URL ||
      !(
        process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
      ),
    "Unknown-slug responses require the isolated public Supabase test database.",
  );

  for (const route of invalidRoutes) {
    const response = await page.goto(route, { waitUntil: "domcontentloaded" });
    expect(response?.status() ?? null, route).toBe(404);
  }
});

const keyScreenshots = new Map([
  ["/", "home"],
  ["/tymy/a-tym", "team-a"],
  ["/hraci", "players"],
  ["/zapasy", "matches"],
  ["/partneri", "partners"],
  ["/kontakt", "contact"],
]);

const adminRoutes = [
  ["/admin", "dashboard"],
  ["/admin/matches", "matches"],
  ["/admin/players", "players"],
  ["/admin/standings", "standings"],
  ["/admin/partners", "partners"],
  ["/admin/staff", "staff"],
  ["/admin/settings", "settings"],
] as const;
const responsiveAxeRoutes = new Set([
  ...keyScreenshots.keys(),
  ...adminRoutes.map(([route]) => route),
]);

type AxeViolation = Readonly<{
  id: string;
  impact: string | null;
  nodes: readonly Readonly<{ failureSummary: string | null; target: readonly string[] }>[];
}>;

type HomepagePerformanceSample = Readonly<{
  cumulativeLayoutShift: number;
  domContentLoadedMs: number;
  firstContentfulPaintMs: number | null;
  largestContentfulPaintMs: number | null;
  sameOriginEncodedBytes: number;
  sameOriginResourceCount: number;
  viewport: string;
}>;

test("MASTER 03: responsive public and admin route review", async ({ page }) => {
  test.setTimeout(300_000);

  const issues: { route: string; viewport: string; violation: AxeViolation }[] = [];
  const pageErrors: { message: string; route: string; viewport: string }[] = [];
  const routeResults: { route: string; status: number | null; viewport: string }[] = [];
  const homepagePerformance: HomepagePerformanceSample[] = [];
  await page.addInitScript(() => {
    const auditWindow = window as Window & {
      __master03Performance?: { cls: number; lcpMs: number | null };
    };
    const state = { cls: 0, lcpMs: null as number | null };
    auditWindow.__master03Performance = state;
    new PerformanceObserver((entries) => {
      for (const entry of entries.getEntries()) state.lcpMs = entry.startTime;
    }).observe({ buffered: true, type: "largest-contentful-paint" });
    new PerformanceObserver((entries) => {
      for (const entry of entries.getEntries()) {
        const layoutShift = entry as PerformanceEntry & {
          hadRecentInput?: boolean;
          value?: number;
        };
        if (!layoutShift.hadRecentInput) state.cls += layoutShift.value ?? 0;
      }
    }).observe({ buffered: true, type: "layout-shift" });
  });
  page.on("pageerror", (error) => {
    pageErrors.push({ message: error.message, route: page.url(), viewport: "active" });
  });

  const capture = async (group: "admin" | "public", name: string, viewport: string) => {
    if (!screenshotsEnabled) return;
    const directory = path.resolve("artifacts/master03/screenshots");
    await mkdir(directory, { recursive: true });
    await page.screenshot({
      fullPage: true,
      path: path.join(directory, `${group}-${name}-${viewport}.jpg`),
      quality: 84,
      type: "jpeg",
    });
  };

  const auditPage = async (
    route: string,
    viewport: (typeof viewports)[number],
    expectedStatus: number | readonly number[] = 200,
  ) => {
    const response = await page.goto(route, { waitUntil: "domcontentloaded" });
    const status = response?.status() ?? null;
    routeResults.push({ route, status, viewport: viewport.name });
    const expectedStatuses = typeof expectedStatus === "number" ? [expectedStatus] : expectedStatus;
    expect(expectedStatuses, `${route} status at ${viewport.name}`).toContain(status);

    if (response?.headers()["content-type"]?.includes("text/html")) {
      await expect(
        page.locator("main").first(),
        `${route} should finish rendering its page shell at ${viewport.name}`,
      ).toBeVisible();

      if (route === "/klub") {
        await expect(
          page.locator('header img[src*="logo-sparta-sosnova-reversed.svg"]'),
        ).toHaveAttribute("loading", "eager");
      }

      const layout = await page.evaluate(() => ({
        documentWidth: document.documentElement.scrollWidth,
        viewportWidth: window.innerWidth,
      }));
      expect(
        layout.documentWidth,
        `${route} should not overflow horizontally at ${viewport.name}`,
      ).toBeLessThanOrEqual(layout.viewportWidth);
      if (route === "/zapasy") {
        const narrowestMatchCard = await page
          .locator("article")
          .evaluateAll((cards) =>
            Math.min(...cards.map((card) => card.getBoundingClientRect().width)),
          );
        expect(
          narrowestMatchCard,
          `match cards should retain a usable width at ${viewport.name}`,
        ).toBeGreaterThanOrEqual(280);
      }

      if (viewport.name === "desktop-1440" || responsiveAxeRoutes.has(route)) {
        await page.addScriptTag({ path: axeScriptPath });
        const violations = await page.evaluate(async () => {
          const axe = (
            window as unknown as {
              axe: {
                run: (root: Document, options: object) => Promise<{ violations: AxeViolation[] }>;
              };
            }
          ).axe;
          const result = await axe.run(document, {
            runOnly: {
              type: "tag",
              values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"],
            },
          });
          return result.violations;
        });
        issues.push(
          ...violations.map((violation) => ({ route, viewport: viewport.name, violation })),
        );
      }
    }
  };

  if (adminEmail && adminPassword) {
    await page.goto("/admin/login");
    await page.getByLabel("E-mail").fill(adminEmail);
    await page.getByLabel("Heslo").fill(adminPassword);
    await page.getByRole("button", { name: "Přihlásit se" }).click();
    await expect(page).toHaveURL(/\/admin$/u);
  }

  for (const viewport of viewports) {
    await page.setViewportSize({ width: viewport.width, height: viewport.height });
    await page.goto("/", { waitUntil: "load" });
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(250);
    homepagePerformance.push(
      await page.evaluate((viewportName): HomepagePerformanceSample => {
        const navigation = performance.getEntriesByType("navigation")[0] as
          PerformanceNavigationTiming | undefined;
        const sameOriginResources = performance
          .getEntriesByType("resource")
          .filter(
            (entry): entry is PerformanceResourceTiming =>
              entry instanceof PerformanceResourceTiming &&
              new URL(entry.name).origin === window.location.origin,
          );
        const paints = performance.getEntriesByType("paint");
        const firstContentfulPaint = paints.find(
          (entry) => entry.name === "first-contentful-paint",
        );
        const auditWindow = window as Window & {
          __master03Performance?: { cls: number; lcpMs: number | null };
        };
        return {
          cumulativeLayoutShift: auditWindow.__master03Performance?.cls ?? 0,
          domContentLoadedMs: navigation?.domContentLoadedEventEnd ?? 0,
          firstContentfulPaintMs: firstContentfulPaint?.startTime ?? null,
          largestContentfulPaintMs: auditWindow.__master03Performance?.lcpMs ?? null,
          sameOriginEncodedBytes: sameOriginResources.reduce(
            (sum, entry) => sum + entry.encodedBodySize,
            0,
          ),
          sameOriginResourceCount: sameOriginResources.length,
          viewport: viewportName,
        };
      }, viewport.name),
    );
    await page.keyboard.press("Tab");
    await expect(page.locator('a[href="#main-content"]')).toBeFocused();

    for (const route of publicRoutes) {
      await auditPage(route, viewport, optionalDetailRoutes.has(route) ? [200, 404] : 200);
      const screenshotName = keyScreenshots.get(route);
      if (screenshotName) await capture("public", screenshotName, viewport.name);
    }
    if (adminEmail && adminPassword) {
      for (const [route, name] of adminRoutes) {
        await auditPage(route, viewport);
        if (route === "/admin" || route === "/admin/staff" || route === "/admin/settings") {
          await capture("admin", name, viewport.name);
        }
      }
    }
  }

  if (screenshotsEnabled) {
    const evidenceDirectory = path.resolve("artifacts/master03");
    await mkdir(evidenceDirectory, { recursive: true });
    await writeFile(
      path.join(evidenceDirectory, "visual-audit.json"),
      JSON.stringify({ issues, pageErrors, routeResults, viewports }, null, 2),
      "utf8",
    );
  }

  if (process.env.MASTER03_CAPTURE_PERFORMANCE === "true") {
    const evidenceDirectory = path.resolve("artifacts/master03");
    await mkdir(evidenceDirectory, { recursive: true });
    await writeFile(
      path.join(evidenceDirectory, "performance-audit.json"),
      JSON.stringify(
        { capturedAt: new Date().toISOString(), homepage: homepagePerformance },
        null,
        2,
      ),
      "utf8",
    );
  }

  expect(pageErrors, "public/admin routes should not throw browser errors").toEqual([]);
  expect(issues, "WCAG 2.2 A/AA checks should pass").toEqual([]);
});
