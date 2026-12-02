import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "./tests/t024-e2e",
  testMatch: "matches.spec.ts",
  forbidOnly: Boolean(process.env.CI),
  reporter: process.env.CI ? "github" : "list",
  use: {
    baseURL: "http://127.0.0.1:3000",
    trace: "retain-on-failure",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: [
    {
      command: "node scripts/start-e2e-dev.mjs",
      url: "http://127.0.0.1:3000/foundation",
      reuseExistingServer: false,
      env: {
        T035_E2E_FIXTURE_SCRIPT: "tests/e2e/fixtures/t024-public-api.mjs",
        T035_E2E_PUBLISHABLE_KEY: "sb_publishable_t024_local_fixture",
        SITE_URL: "http://127.0.0.1:3000",
      },
    },
  ],
});
