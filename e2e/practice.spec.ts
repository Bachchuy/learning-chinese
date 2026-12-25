import { expect, test } from "@playwright/test";

const practiceRoutes = [
  "/practice",
  "/practice/fill-blank",
  "/practice/listening",
  "/practice/sentence",
];

for (const route of practiceRoutes) {
  test(`practice route ${route} loads and renders`, async ({ page }) => {
    const pageErrors: Error[] = [];
    page.on("pageerror", (error) => pageErrors.push(error));

    await page.goto(route, { waitUntil: "networkidle" });
    const bodyText = await page.locator("body").innerText();
    expect(bodyText.trim().length).toBeGreaterThan(20);
    expect(bodyText).not.toContain("Không thể tải");
    expect(pageErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });
}
