import fs from "node:fs";
import path from "node:path";
import { expect, test, type Page } from "@playwright/test";

const MAILPIT_BASE = "http://127.0.0.1:55444";
const LOCAL_FIXTURE_PASSWORD = "LocalFixture-2026!";

type AuthCredentials =
  | { mode: "env"; email: string; password: string }
  | { mode: "mailpit"; email: string; password: string };

function readPublicSupabaseUrl(): string {
  const fromEnv = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  if (fromEnv) return fromEnv;

  const envLocalPath = path.join(process.cwd(), ".env.local");
  if (!fs.existsSync(envLocalPath)) return "";

  const content = fs.readFileSync(envLocalPath, "utf8");
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const eqIndex = line.indexOf("=");
    if (eqIndex <= 0) continue;
    const key = line.slice(0, eqIndex).trim();
    if (key !== "NEXT_PUBLIC_SUPABASE_URL") continue;
    const rawValue = line.slice(eqIndex + 1).trim();
    return rawValue.replace(/^(['"])(.*)\1$/, "$2").trim();
  }
  return "";
}

function isLocalSupabaseUrl(rawUrl: string): boolean {
  if (!rawUrl) return false;
  try {
    const parsed = new URL(rawUrl);
    return (
      (parsed.hostname === "127.0.0.1" || parsed.hostname === "localhost") &&
      parsed.port === "55441"
    );
  } catch {
    return false;
  }
}

async function isMailpitReachable(): Promise<boolean> {
  try {
    const res = await fetch(`${MAILPIT_BASE}/api/v1/messages`, {
      signal: AbortSignal.timeout(3_000),
    });
    return res.ok;
  } catch {
    return false;
  }
}

async function resolveAuthCredentials(): Promise<AuthCredentials> {
  const envEmail = process.env.TEST_USER_EMAIL?.trim();
  const envPassword = process.env.TEST_USER_PASSWORD;
  if (envEmail && envPassword) {
    return { mode: "env", email: envEmail, password: envPassword };
  }

  const supabaseUrl = readPublicSupabaseUrl();
  if (isLocalSupabaseUrl(supabaseUrl) && (await isMailpitReachable())) {
    return {
      mode: "mailpit",
      email: `e2e-r2-${Date.now()}@example.com`,
      password: LOCAL_FIXTURE_PASSWORD,
    };
  }

  throw new Error(
    "BLOCKED: Missing TEST_USER_EMAIL/TEST_USER_PASSWORD for remote Supabase, and local Supabase + Mailpit (127.0.0.1:55441 / 55444) is unavailable."
  );
}

interface MailpitSummary {
  ID: string;
  To?: Array<{ Address?: string }>;
}

interface MailpitListResponse {
  messages?: MailpitSummary[];
}

interface MailpitDetailResponse {
  HTML?: string;
}

async function confirmEmailViaMailpit(page: Page, email: string): Promise<void> {
  let matchedMessage: MailpitSummary | undefined;
  for (let attempt = 0; attempt < 30 && !matchedMessage; attempt += 1) {
    const listRes = await fetch(`${MAILPIT_BASE}/api/v1/messages`);
    if (listRes.ok) {
      const data = (await listRes.json()) as MailpitListResponse;
      matchedMessage = data.messages?.find((m) => m.To?.some((to) => to.Address === email));
    }
    if (!matchedMessage) {
      await new Promise((resolve) => setTimeout(resolve, 500));
    }
  }
  expect(matchedMessage, "Mailpit confirmation email not received").toBeTruthy();

  const detailRes = await fetch(`${MAILPIT_BASE}/api/v1/message/${matchedMessage!.ID}`);
  expect(detailRes.ok).toBe(true);
  const detail = (await detailRes.json()) as MailpitDetailResponse;
  const linkMatch = (detail.HTML || "").match(/href="([^"]*\/verify[^"]*)"/i);
  const verifyUrl = linkMatch?.[1]?.replace(/&amp;/g, "&");
  expect(verifyUrl, "Confirmation /verify link missing from Mailpit email").toBeTruthy();

  await page.goto(verifyUrl!, { waitUntil: "domcontentloaded" });
}

async function authenticateAccount(page: Page, creds: AuthCredentials): Promise<void> {
  await page.goto("/account", { waitUntil: "networkidle" });
  const emailInput = page.locator('input[type="email"]');
  const passwordInput = page.locator('input[type="password"]');
  await expect(emailInput).toBeVisible({ timeout: 20_000 });

  await emailInput.fill(creds.email);
  await passwordInput.fill(creds.password);

  if (creds.mode === "mailpit") {
    await page.getByRole("button", { name: "Tạo tài khoản", exact: true }).click();
    await expect(
      page.getByRole("status").filter({ hasText: /Kiểm tra email/i })
    ).toBeVisible({ timeout: 20_000 });
    await confirmEmailViaMailpit(page, creds.email);
  } else {
    await page.getByRole("button", { name: "Đăng nhập", exact: true }).click();
    await page.waitForURL(/\/$/, { timeout: 20_000 });
  }

  await page.goto("/account", { waitUntil: "networkidle" });
  await page.reload({ waitUntil: "networkidle" });
  await expect(page.getByText(creds.email, { exact: true })).toBeVisible({ timeout: 20_000 });
}

test("authenticated Hanyu flow: login -> save vocab to FSRS -> review/grade -> persist lesson_progress", async ({
  page,
}) => {
  test.setTimeout(120_000);

  const pageErrors: Error[] = [];
  page.on("pageerror", (error) => pageErrors.push(error));

  const creds = await resolveAuthCredentials();
  await authenticateAccount(page, creds);

  // 1. Save Hanyu Q1 Lesson 1 vocabulary to FSRS
  await page.goto("/learn/hanyu/v/1/1", { waitUntil: "networkidle" });
  const saveVocabButton = page.getByRole("button", { name: /Lưu từ mới vào FSRS/i });
  await expect(saveVocabButton).toBeVisible({ timeout: 20_000 });
  await saveVocabButton.click();

  await expect(
    page.getByRole("status").filter({ hasText: /Đã lưu .* từ vào Hán Ngữ Q1 · Bài 1/ })
  ).toBeVisible({ timeout: 20_000 });

  const reviewLink = page.getByRole("link", { name: "Ôn ngay với FSRS" });
  await expect(reviewLink).toBeVisible();
  const reviewHref = await reviewLink.getAttribute("href");
  expect(reviewHref).toMatch(/^\/review\?deckId=.+/);
  const deckId = new URL(reviewHref!, "http://127.0.0.1").searchParams.get("deckId");
  expect(deckId).toBeTruthy();

  // 2. Follow link to FSRS review session, grade a card, and verify persisted progress on deck detail
  await reviewLink.click();
  await expect(page).toHaveURL(/\/review\?deckId=/, { timeout: 20_000 });

  const revealButton = page.getByRole("button", { name: /Hiện đáp án/i });
  const completedHeading = page.getByRole("heading", { name: /Xuất sắc! Đã hoàn thành!/i });
  await expect(revealButton.or(completedHeading)).toBeVisible({ timeout: 20_000 });

  if (await completedHeading.isVisible()) {
    const learnMoreButton = page.getByRole("button", { name: /Học thêm 5 từ mới/i });
    if (await learnMoreButton.isVisible()) {
      await learnMoreButton.click();
      await expect(revealButton).toBeVisible({ timeout: 20_000 });
    }
  }

  await revealButton.click();
  const goodButton = page.getByRole("button", { name: /Tốt \(Good\)/i });
  await expect(goodButton).toBeVisible();
  await goodButton.click();

  await expect(
    page.getByText(/Thẻ 2 \/ /).or(completedHeading)
  ).toBeVisible({ timeout: 20_000 });

  await page.goto(`/decks/${encodeURIComponent(deckId!)}`, { waitUntil: "networkidle" });
  await expect(page.getByRole("heading", { name: /Hán Ngữ Q1 · Bài 1/i })).toBeVisible({
    timeout: 20_000,
  });
  await expect(page.getByText(/Tiến độ:\s*[1-9]\d*\/\d+\s*từ/)).toBeVisible({
    timeout: 20_000,
  });

  // 3. Switch module tab -> await Server Action POST -> clear localStorage -> verify Postgres restore
  await page.goto("/learn/hanyu/v/1/1", { waitUntil: "networkidle" });
  const vocabTab = page
    .getByRole("navigation", { name: "Nội dung bài" })
    .getByRole("button", { name: /Từ mới/i });
  await expect(vocabTab).toBeVisible({ timeout: 20_000 });

  const syncPostPromise = page.waitForResponse(
    (res) =>
      res.request().method() === "POST" &&
      Boolean(res.request().headers()["next-action"]) &&
      res.ok(),
    { timeout: 20_000 }
  );
  await vocabTab.click();
  await syncPostPromise;

  await expect(page.getByRole("heading", { name: /^Từ mới$/, level: 2 })).toBeVisible();

  await page.evaluate(() => {
    for (let i = localStorage.length - 1; i >= 0; i -= 1) {
      const key = localStorage.key(i);
      if (key && key.startsWith("nunepaho:")) {
        localStorage.removeItem(key);
      }
    }
  });

  await page.reload({ waitUntil: "networkidle" });
  await expect(page.getByRole("heading", { name: /^Từ mới$/, level: 2 })).toBeVisible({
    timeout: 20_000,
  });

  // 4. Verify lesson roadmap reflects active persisted progress
  await page.goto("/learn/hanyu", { waitUntil: "networkidle" });
  await expect(page.getByRole("heading", { name: /Hành trình Hán ngữ/i })).toBeVisible({
    timeout: 20_000,
  });
  await expect(page.getByText("Bước tiếp theo").first()).toBeVisible({ timeout: 20_000 });

  expect(pageErrors).toEqual([]);
});
