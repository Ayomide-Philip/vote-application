import { test, expect } from "@playwright/test";

test("Login", async ({ page }) => {
  await page.goto("http://localhost:3000/");
  await page.getByRole("banner").getByRole("link", { name: "Sign In" }).click();
  await page
    .getByRole("textbox", { name: "Institutional Email" })
    .fill("a@gmail.com");
  await page.getByRole("textbox", { name: "Password" }).fill("12345678");
  await page.getByRole("button", { name: "Sign In to Ballot" }).click();

  await expect(page).toHaveURL("http://localhost:3000/dashboard");
});
