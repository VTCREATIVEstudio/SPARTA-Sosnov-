import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "./tests/t025-e2e",
  testMatch: "standings.spec.ts",
  forbidOnly: Boolean(process.env.CI),
  reporter: process.env.CI ? "github" : "list",
  use: {
    baseURL: "http://127.0.0.1:3000",
    trace: "on-first-retry",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: [
    {
      command: "node scripts/start-e2e-dev.mjs",
      url: "http://127.0.0.1:3000/foundation",
      reuseExistingServer: false,
      env: {
        T035_E2E_FIXTURE_SCRIPT: "tests/e2e/fixtures/t025-public-api.mjs",
        T035_E2E_PUBLISHABLE_KEY: "sb_publishable_t025_local_fixture",
        SITE_URL: "http://127.0.0.1:3000",
      },
    },
  ],
});
