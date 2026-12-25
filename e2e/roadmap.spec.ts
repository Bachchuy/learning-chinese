import { expect, test } from "@playwright/test";

test("Hanyu roadmap lists lessons and navigates to lesson 1", async ({ page }) => {
  const pageErrors: Error[] = [];
  page.on("pageerror", (error) => pageErrors.push(error));

  const response = await page.goto("/learn/hanyu", { waitUntil: "networkidle" });
  expect(response?.status()).toBe(200);

  await expect(page.getByRole("heading", { name: /Hành trình Hán ngữ/i })).toBeVisible();
  const lessonLink = page.locator('a[href="/learn/hanyu/v/1/1"]').first();
  await expect(lessonLink).toBeVisible();
  await lessonLink.click();

  await expect(page).toHaveURL(/\/learn\/hanyu\/v\/1\/1$/);
  await expect(page.locator("h1[lang='zh-Hans']")).toBeVisible();
  expect(pageErrors).toEqual([]);
});
