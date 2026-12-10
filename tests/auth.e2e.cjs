/* eslint-disable @typescript-eslint/no-require-imports -- standalone Playwright runner */
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || "playwright");
const assert = require("node:assert/strict");
const base = process.env.TEST_APP_URL || "http://localhost:3107";
const mail = "http://127.0.0.1:55444";
if (!["localhost","127.0.0.1"].includes(new URL(base).hostname) || new URL(base).port !== "3107") throw Error("Isolated R3.2 local app only");
const password = "LocalFixture-2026!";
const run = Date.now();
async function confirmEmail(page, email) {
  let msg;
  for(let i=0;i<30&&!msg;i++){
    const r=await fetch(mail+"/api/v1/messages");
    if(r.ok){const d=await r.json();msg=d.messages.find(m=>m.To?.some(x=>x.Address===email));}
    if(!msg)await new Promise(r=>setTimeout(r,500));
  }
  assert.ok(msg,"Mailpit confirmation not received");
  const r=await fetch(mail+"/api/v1/message/"+msg.ID);
  const d=await r.json();
  const link=(d.HTML||"").match(/href="([^"]*\/verify[^"]*)"/i)?.[1]?.replace(/&amp;/g,"&");
  assert.ok(link,"Confirmation link missing");
  assert.equal(new URL(link).hostname,"127.0.0.1");
  await page.goto(link,{waitUntil:"domcontentloaded"});
}
async function signup(page,email){
  await page.goto(base+"/account");
  await page.locator('input[type=email]').fill(email);
  await page.locator('input[type=password]').fill(password);
  await page.getByRole("button",{name:"Tạo tài khoản",exact:true}).click();
  await page.getByRole("status").filter({hasText:"Kiểm tra email"}).waitFor({timeout:20000});
  await confirmEmail(page,email);
  await page.goto(base+"/account");
  await page.getByText(email,{exact:true}).waitFor({timeout:20000});
  console.log("PASS signup + confirmation");
}
async function logout(page){
  await page.goto(base+"/account");
  await page.getByRole("button",{name:"Đăng xuất",exact:true}).click();
  await page.waitForURL(base+"/",{timeout:20000});
  await page.goto(base+"/account");
  await page.locator("input[type=email]").waitFor({timeout:20000});
}
async function login(page,email){
  await page.goto(base+"/account");
  await page.locator("input[type=email]").fill(email);
  await page.locator("input[type=password]").fill(password);
  await page.getByRole("button",{name:"Đăng nhập",exact:true}).click();
  await page.waitForURL(base+"/",{timeout:20000});
}
(async()=>{const browser=await chromium.launch({headless:true});
try{
 const ca=await browser.newContext(),cb=await browser.newContext(),cg=await browser.newContext();
 const a=await ca.newPage(),b=await cb.newPage(),g=await cg.newPage();
 const emailA="r32-a-"+run+"@example.com", emailB="r32-b-"+run+"@example.com";
 await signup(a,emailA);await signup(b,emailB);
 await logout(a); await login(a,emailA); await a.goto(base+"/account"); await a.reload();
 await a.getByText(emailA,{exact:true}).waitFor({timeout:15000}); console.log("PASS login + reload session");
 await a.goto(base+"/decks"); await a.getByRole("button",{name:"Tạo bộ thẻ mới",exact:true}).click();
 const deckName="R32 private "+run;
 await a.getByPlaceholder(/Ví dụ: Từ vựng/).fill(deckName);
 await a.getByRole("button",{name:"Tạo bộ thẻ",exact:true}).click();
 const link=a.getByRole("link",{name:deckName,exact:true});
 await link.waitFor({timeout:20000});
 const path=await link.getAttribute("href");assert.ok(path?.startsWith("/decks/"));
 await b.goto(base+"/decks");
 await b.getByText("Bạn chưa có bộ thẻ cá nhân nào").waitFor({timeout:15000});
 assert.equal(await b.getByRole("link",{name:deckName,exact:true}).count(),0);
 await b.goto(base+path);await b.getByText(/không tìm thấy|không tồn tại/i).first().waitFor({timeout:15000});
 await g.goto(base+path);await g.getByText(/không tìm thấy|không tồn tại/i).first().waitFor({timeout:15000});
 console.log("PASS A creates deck; B and guest cannot list/read");
 // Capture a legitimate delete request for A's disposable fixture deck, then
 // execute it using B's independent cookie context on this local staging app.
 await a.goto(base+"/decks");
 await a.getByRole("link",{name:deckName,exact:true}).waitFor();
 await a.getByTitle("Xóa bộ thẻ",{exact:true}).click();
 let denied=false;
 a.on("dialog",d=>d.dismiss());
 await a.route(base+"/decks",async route=>{
   const req=route.request();
   if(req.method()!=="POST" || !req.headers()["next-action"] || !req.postData()?.includes(path.split("/").pop())) return route.continue();
   const headers=req.headers();
   const res=await b.request.post(base+"/decks",{headers:{"next-action":headers["next-action"],"content-type":headers["content-type"],"accept":headers.accept||"text/x-component","origin":base},data:req.postData()});
   const body=await res.text();
   denied=res.ok() && body.includes('"success":false');
   await route.fulfill({status:res.status(),contentType:res.headers()["content-type"],body});
 });
 await a.locator("button").filter({hasText:"Xóa bộ thẻ"}).click();
 for(let i=0;i<30&&!denied;i++)await new Promise(r=>setTimeout(r,300));
 assert.ok(denied,"B delete action was not explicitly rejected");
 await a.unroute(base+"/decks");
 await a.goto(base+path);
 await a.getByText(deckName,{exact:true}).first().waitFor({timeout:15000});
 console.log("PASS B cannot delete A deck through actual Server Action");
 await a.goto(base+"/review");
 await a.getByRole("button",{name:/Hiện đáp án/}).click();
 await a.getByRole("button",{name:/Tốt \(Good\)/}).click();
 await a.getByText(/Thẻ 2 \/ /).waitFor({timeout:15000});
 console.log("PASS authenticated review persisted and advanced");
 await b.goto(base+"/review");
 await b.getByText(/Thẻ 1 \/ /).waitFor({timeout:15000});
 await b.getByText(/Từ mới.*0\//).waitFor({timeout:15000});
 console.log("PASS B independent review progress");
 await logout(a);await a.goto(base+"/review");await a.getByRole("alert").filter({hasText:"đăng nhập"}).waitFor({timeout:15000});
 console.log("PASS logout rejects review");
 await ca.close();await cb.close();await cg.close();
}finally{await browser.close()}})().catch(e=>{console.error(String(e.message).replace(/https?:\/\/[^\s]+/g,"[URL]"));process.exitCode=1});
