import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "./tests/t024-e2e",
  testMatch: "matches-no-env.spec.ts",
  forbidOnly: Boolean(process.env.CI),
  reporter: process.env.CI ? "github" : "list",
  use: {
    baseURL: "http://127.0.0.1:3000",
    trace: "on-first-retry",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    command: "npm run dev -- --hostname 127.0.0.1 --port 3000",
    url: "http://127.0.0.1:3000/foundation",
    reuseExistingServer: false,
    env: {
      NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "",
      NEXT_PUBLIC_SUPABASE_URL: "",
      SITE_URL: "http://127.0.0.1:3000",
    },
  },
});
