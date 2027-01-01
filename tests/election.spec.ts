import { test, expect } from "@playwright/test";

test("test", async ({ page }) => {
  await page.goto("http://localhost:3000/dashboard");
  await page.goto("http://localhost:3000/login");
  await expect(
    page.getByRole("button", { name: "Sign In to Ballot" }),
  ).toBeVisible();
  await page
    .getByRole("textbox", { name: "Institutional Email" })
    .fill("a@gmail.com");
  await page.getByRole("textbox", { name: "Password" }).fill("12345678");
  await page.getByRole("textbox", { name: "Password" }).press("Enter");

  await expect(page).toHaveURL("/dashboard");
  await expect(page.getByRole("link", { name: "Dashboard" })).toBeVisible();

  await page.getByRole("link", { name: "Create Election" }).click();
  await page
    .getByRole("textbox", { name: "Election Title" })
    .fill("Faculty of Computing Science and Engineering");
  await page.getByRole("textbox", { name: "Description & Agenda" }).click();
  await page
    .getByRole("textbox", { name: "Description & Agenda" })
    .fill(
      "This is the official poll of the faculty of computing science and engineering, for voting for all the available posts",
    );
  await page
    .getByRole("textbox", { name: "Start Time" })
    .fill("2027-01-03T00:00");
  await page.getByRole("textbox", { name: "End Time" }).press("Tab");
  await page
    .getByRole("textbox", { name: "End Time" })
    .fill("2027-01-07T00:00");
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page.getByRole("button", { name: "Back" })).toBeVisible();
  await page.getByRole("textbox", { name: "Sample Student Email" }).click();
  await page
    .getByRole("textbox", { name: "Sample Student Email" })
    .fill("f.last.csc2023011@student.oauife.edu.ng");
  await expect(
    page.getByRole("button", { name: "student.oauife.edu.ng Must" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "2023* (3d)" }).click();

  await page.getByRole("button", { name: "Continue" }).click();
  await expect(
    page.getByRole("button", { name: "Publish Election" }),
  ).toBeVisible();
  await page.getByText("Accession CodeBallot").click();
  await page
    .getByRole("button", { name: "Live tallies Participants can" })
    .click();
  await page.getByRole("textbox", { name: "Accession Code" }).click();
  await page
    .getByRole("textbox", { name: "Accession Code" })
    .fill("OAU-COMP-001");
  await page.getByRole("button", { name: "Publish Election" }).click();
});
