/* eslint-disable @typescript-eslint/no-require-imports -- standalone CommonJS smoke runner with optional local module path */
// Run against an isolated local app, never production. Optional PLAYWRIGHT_MODULE
// can point to an already installed Playwright package.
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || "playwright");
const assert = require("node:assert/strict");
const base = process.env.TEST_APP_URL || "http://localhost:3107";
if (!["localhost","127.0.0.1","[::1]"].includes(new URL(base).hostname)) throw Error("Local staging only");
(async () => {
  const browser = await chromium.launch({ headless: true });
  try {
    for (const width of [360,768,1280]) {
      const context = await browser.newContext({ viewport: { width, height: 850 } });
      const page = await context.newPage();
      for (const route of ["/","/account","/dictionary","/decks","/practice","/review"]) {
        const response = await page.goto(base + route, { waitUntil: "domcontentloaded", timeout: 45000 });
        assert.equal(response.status(),200);
        await page.waitForSelector("main",{timeout:15000});
        if (route === "/review") await page.getByRole("alert").filter({hasText:"đăng nhập"}).waitFor({timeout:15000});
        if (route === "/account") await page.locator("input[type=email]").waitFor();
        if (route === "/dictionary") await page.getByRole("textbox").first().waitFor();
        const layout = await page.evaluate(() => ({ width: document.documentElement.clientWidth, scroll: document.documentElement.scrollWidth }));
        console.log(width,route,"HTTP",response.status(),"overflow",layout.scroll-layout.width);
        assert.ok(layout.scroll <= layout.width + 1,route + " overflow " + width);
      }
      await context.close();
    }
    const response = await fetch(base + "/api/dictionary/search?q=nihao");
    assert.equal(response.status,200);
    assert.ok((await response.json()).results.some(x=>x.hanzi==="你好"));
    console.log("dictionary API fixture PASS");
  } finally { await browser.close(); }
})().catch(e=>{console.error(e.message);process.exitCode=1;});
