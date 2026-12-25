import { expect, test } from "@playwright/test";

test("Hanyu lesson renders FSRS action and module tabs", async ({ page }) => {
  const pageErrors: Error[] = [];
  page.on("pageerror", (error) => pageErrors.push(error));

  const response = await page.goto("/learn/hanyu/v/1/1", { waitUntil: "networkidle" });
  expect(response?.status()).toBe(200);

  await expect(page.locator("h1[lang='zh-Hans']")).toBeVisible();
  await expect(page.getByRole("button", { name: /Lưu từ mới vào FSRS/i })).toBeVisible();

  const vocabTab = page.getByRole("navigation", { name: "Nội dung bài" }).getByRole("button", { name: /Từ mới/i });
  await expect(vocabTab).toBeVisible();
  await vocabTab.click();
  await expect(page.getByRole("heading", { name: /^Từ mới$/, level: 2 })).toBeVisible();

  expect(pageErrors).toEqual([]);
});

test("Hanyu lesson stays usable at 360px mobile viewport", async ({ page }) => {
  const pageErrors: Error[] = [];
  page.on("pageerror", (error) => pageErrors.push(error));

  await page.setViewportSize({ width: 360, height: 800 });
  const response = await page.goto("/learn/hanyu/v/1/1", { waitUntil: "networkidle" });
  expect(response?.status()).toBe(200);

  await expect(page.locator("h1[lang='zh-Hans']")).toBeVisible();
  await expect(page.getByRole("button", { name: /Lưu từ mới vào FSRS/i })).toBeVisible();
  expect(pageErrors).toEqual([]);
});
