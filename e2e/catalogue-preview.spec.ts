import { expect, test } from "@playwright/test";

test("a visitor sees a few pieces, no prices, and is asked to sign in", async ({ page }) => {
  await page.goto("/collection");
  await expect(page.getByRole("heading", { name: "Rings", exact: true })).toBeVisible();
  await expect(page.getByRole("link", { name: "Sign in for price" })).toHaveCount(16);
  await expect(page.getByRole("main")).not.toContainText("$");

  const quote = page.getByRole("link", { name: "Quote this design" });
  await expect(quote).toHaveCount(16);
  await expect(quote.first()).toHaveAttribute("href", /^https:\/\/wa\.me\/12014563015\?text=.*RG02012/);

  await page.getByRole("link", { name: "Sign in for price" }).first().click();
  const panel = page.getByRole("dialog");
  await expect(panel.getByLabel("Password")).toBeVisible();
  await expect(panel).toContainText("Double Flower Open Ring (RG02012)");
  await panel.getByRole("button", { name: "Request access" }).click();
  await expect(panel.getByLabel("Company name")).toBeVisible();
  await panel.getByRole("button", { name: "Close" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
});

test("the home page leads to the catalogue preview", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "See the catalogue" }).click();
  await expect(page).toHaveURL(/\/collection$/);
  await expect(page.getByText("Sign in to see all rings")).toBeAttached();
});

test("a tap before the page has finished loading still remembers the piece", async ({ page }) => {
  await page.goto("/login?for=Double%20Flower%20Open%20Ring%20(RG02012)");
  await expect(page.getByRole("dialog")).toContainText("Double Flower Open Ring (RG02012)");
});
