import { expect, test } from "@playwright/test";

test("renders the neutral technical foundation route", async ({ page }) => {
  await page.goto("/foundation");

  await expect(page.getByRole("heading", { name: "Technical foundation" })).toBeVisible();
  await expect(page.getByRole("status")).toHaveText("Foundation ready");
});
