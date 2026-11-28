import { test, expect } from "@playwright/test";

test.describe("Authentication", () => {
  test("landing page loads and navigates to login", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("link", { name: /start/i })).toBeVisible();
    await page.getByRole("link", { name: /start/i }).click();
    await expect(page).toHaveURL(/\/login/);
    await expect(page.getByRole("heading", { level: 1, name: "Welcome back", exact: true })).toBeVisible();
  });

  test("demo user can sign in and reach dashboard", async ({ page }) => {
    await page.goto("/login");
    await page.getByLabel("Email Address").fill("user@test.com");
    await page.getByLabel("Password").fill("password123");
    await page.getByRole("button", { name: /sign in/i }).click();
    await expect(page).toHaveURL(/\/dashboard/, { timeout: 30_000 });
    await expect(page.getByRole("heading", { level: 1, name: /^Welcome back,/i })).toBeVisible();
  });
});
