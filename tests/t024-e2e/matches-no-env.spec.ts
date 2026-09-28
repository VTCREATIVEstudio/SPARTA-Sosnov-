import { expect, test } from "@playwright/test";

test("match routes return safe HTTP responses when public Supabase configuration is missing", async ({
  page,
}) => {
  for (const [path, heading] of [
    ["/zapasy", "Zápasová data jsou dočasně nedostupná"],
    ["/zapasy/t024-e2e-scheduled", "Zápas je dočasně nedostupný"],
    ["/zapasy/archiv", "Archiv je dočasně nedostupný"],
  ]) {
    const response = await page.goto(path);
    expect(response?.status()).toBe(200);
    await expect(page.getByText(heading).first()).toBeVisible();
    await expect(page.locator("meta[name='robots']")).toHaveAttribute("content", "noindex, follow");
  }
});
