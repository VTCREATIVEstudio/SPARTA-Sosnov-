import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "./tests/t029-env-e2e",
  forbidOnly: Boolean(process.env.CI),
  reporter: process.env.CI ? "github" : "list",
  use: {
    baseURL: "http://127.0.0.1:3215",
    screenshot: "only-on-failure",
    trace: "on-first-retry",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    command: "npm run build && npm run start -- --hostname 127.0.0.1 --port 3215",
    url: "http://127.0.0.1:3215/",
    timeout: 120_000,
    reuseExistingServer: false,
    env: {
      VERCEL_ENV: "preview",
      VERCEL_BRANCH_URL: "sparta-preview-test.vercel.app",
      VERCEL_URL: "sparta-unique-preview-test.vercel.app",
      SITE_URL: "https://production.example",
      NEXT_PUBLIC_SUPABASE_URL: "",
      NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "",
      SUPABASE_SECRET_KEY: "",
    },
  },
});
