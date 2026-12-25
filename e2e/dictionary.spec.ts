import { expect, test } from "@playwright/test";

test("dictionary searches pinyin and hanzi without page errors", async ({ page }) => {
  const pageErrors: Error[] = [];
  page.on("pageerror", (error) => pageErrors.push(error));

  const response = await page.goto("/dictionary", { waitUntil: "networkidle" });
  expect(response?.status()).toBe(200);
  await expect(page.getByRole("heading", { name: /Từ điển Tiếng Trung/i })).toBeVisible();

  const searchInput = page.locator('input[type="text"]').first();
  await expect(searchInput).toBeVisible();

  const pinyinResponsePromise = page.waitForResponse(
    (res) => res.url().includes("/api/dictionary/search") && res.url().includes("ni")
  );
  await searchInput.fill("ni hao");
  const pinyinResponse = await pinyinResponsePromise;
  expect(pinyinResponse.ok()).toBe(true);

  const hanziResponsePromise = page.waitForResponse(
    (res) => res.url().includes("/api/dictionary/search")
  );
  await searchInput.fill("你好");
  const hanziResponse = await hanziResponsePromise;
  expect(hanziResponse.ok()).toBe(true);

  await expect(page.getByRole("heading", { name: /Từ điển Tiếng Trung/i })).toBeVisible();
  expect(pageErrors).toEqual([]);
});
