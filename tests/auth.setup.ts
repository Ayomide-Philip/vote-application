import { test, expect } from "@playwright/test";

test("authenticate once", async ({ page }) => {
  await page.goto("/login");
  await page.getByLabel("Institutional Email").fill("a@gmail.com");
  await page.getByRole("textbox", { name: "Password" }).fill("12345678");
  await page.getByRole("button", { name: "Sign In to Ballot" }).click();

  await expect(page).toHaveURL(/\/dashboard/);
  await page.context().storageState({ path: "playwright/.auth/user.json" });
});
