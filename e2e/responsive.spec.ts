import { test, expect } from "@playwright/test";

for (const viewport of [{width:1440,height:900},{width:390,height:844}]) {
  test.describe(`Responsive core workflow ${viewport.width}x${viewport.height}`, () => {
    test.use({ viewport });
    test("login, dashboard, study pages and mock catalogs", async ({ page }, testInfo) => {
      await page.goto("/login");
      await page.getByLabel("Email Address").fill("user@test.com");
      await page.getByLabel("Password").fill("password123");
      await page.getByRole("button", { name: /sign in/i }).click();
      await expect(page).toHaveURL(/\/dashboard/, {timeout:30000});
      await expect(page.getByRole("heading", {level:1,name:/^Welcome back,/i})).toBeVisible();
      await expect(page.getByRole("heading", {name:"Daily Goal Progress"})).toBeVisible();
      await expect(page.getByRole("heading", {name:"Recent Mock Performance"})).toBeVisible();
      await page.screenshot({path:testInfo.outputPath("dashboard.png"),fullPage:true});
      for (const [route, heading] of [
        ["/quant","Quantitative Aptitude"],
        ["/varc","Verbal Ability & Reading Comprehension"],
        ["/lrdi","Logical Reasoning & Data Interpretation"],
        ["/mock-tests","Mock Tests & PYQ Sectionals"],
        ["/pyq","Previous Year CAT Papers"],
      ]) {
        await page.goto(route);
        await expect(page.getByRole("heading",{level:1,name:heading,exact:true})).toBeVisible({timeout:30000});
        expect(new URL(page.url()).pathname).toBe(route);
      }
      await expect(page.getByRole("link",{name:/^(Start Mock|Retake)$/}).first()).toBeVisible();
      await page.screenshot({path:testInfo.outputPath("pyq-catalog.png"),fullPage:true});
    });
  });
}
