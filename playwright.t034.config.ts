import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "./tests/e2e",
  testMatch: "homepage.spec.ts",
  forbidOnly: Boolean(process.env.CI),
  reporter: process.env.CI ? "github" : "list",
  use: {
    baseURL: "http://127.0.0.1:3000",
    trace: "retain-on-failure",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: [
    {
      command: "node tests/e2e/fixtures/t034-homepage-api.mjs",
      url: "http://127.0.0.1:54332/health",
      reuseExistingServer: false,
    },
    {
      command: "npm run dev -- --hostname 127.0.0.1 --port 3000",
      url: "http://127.0.0.1:3000/foundation",
      reuseExistingServer: false,
      env: {
        NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "sb_publishable_t034_local_fixture",
        NEXT_PUBLIC_SUPABASE_URL: "http://127.0.0.1:54332",
        NEXT_DIST_DIR: ".next-t034-e2e",
        SITE_URL: "http://127.0.0.1:3000",
      },
    },
  ],
});
