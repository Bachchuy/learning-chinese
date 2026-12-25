import { expect, test } from "@playwright/test";

test("review page renders cleanly for guest with zero runtime errors", async ({ page }) => {
  const pageErrors: Error[] = [];
  page.on("pageerror", (error) => pageErrors.push(error));

  const response = await page.goto("/review", { waitUntil: "networkidle" });
  expect(response?.status()).toBe(200);

  await expect(
    page.getByRole("link", { name: /đăng nhập/i }).or(page.getByRole("heading")).first()
  ).toBeVisible();

  expect(pageErrors).toEqual([]);
});
