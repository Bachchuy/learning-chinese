/* eslint-disable @typescript-eslint/no-require-imports -- standalone local-only Playwright test */
const { chromium }=require(process.env.PLAYWRIGHT_MODULE||"playwright");
const assert=require("node:assert/strict");
const base=process.env.TEST_APP_URL||"http://127.0.0.1:3107";
const endpoint=base+"/api/local-textbook-audio/hanyu/v1/l2";
if(!["localhost","127.0.0.1"].includes(new URL(base).hostname))throw Error("Local only");
(async()=>{const browser=await chromium.launch({headless:true});try{
const page=await browser.newPage({viewport:{width:360,height:800}});
const errors=[];page.on("pageerror",e=>errors.push(e.message));
const api=await page.request.get(endpoint);assert.equal(api.status(),200);
const clips=await api.json();assert.equal(clips.length,171);assert.equal(new Set(clips).size,171);
for(const clip of clips){
 const r=await page.request.get(endpoint+"?clip="+clip,{headers:{Range:"bytes=0-999"}});
 assert.equal(r.status(),206,clip);assert.equal((await r.body()).length,1000,clip);
}
for(let n=13;n<=18;n++){const r=await page.request.get(endpoint+"?page="+n);assert.equal(r.status(),200);assert.equal(r.headers()["content-type"],"image/jpeg");assert.equal((await r.body())[0],255);}
assert.equal((await page.request.get(endpoint+"?clip=../l1")).status(),404);
assert.equal((await page.request.get(endpoint+"?page=19")).status(),404);
assert.equal((await page.request.get(endpoint+"?clip=line-0",{headers:{"sec-fetch-site":"cross-site"}})).status(),404);
assert.equal((await page.request.get(endpoint+"?clip=line-0",{headers:{Range:"bytes=99999999-"}})).status(),416);
await page.addInitScript(()=>{window.events=[];const Native=window.Audio;window.Audio=function(...args){const a=new Native(...args);a.addEventListener("playing",()=>window.events.push({url:a.currentSrc,rate:a.playbackRate}));return a;};});
await page.goto(base+"/learn/hanyu/2");await page.getByText("171 đoạn thu gốc · local").waitFor();
async function layout(){assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+1),"overflow");}
async function play(label,id){const n=await page.evaluate(()=>window.events.length);await page.getByRole("button",{name:label,exact:true}).click();await page.waitForFunction(({n,id})=>window.events.slice(n).some(x=>x.url.endsWith("?clip="+id)),{n,id});}
assert.equal(await page.locator('button[aria-label^="Nghe câu "]').count(),4);
await play("Nghe câu 1","line-0");await page.getByRole("button",{name:"Ẩn Pinyin",exact:true}).click();await page.getByRole("button",{name:"Hiện Pinyin",exact:true}).click();
await page.getByText("Ảnh giáo trình · Trang 13",{exact:true}).first().click();await page.locator('img[alt*="trang 13"]').first().waitFor({state:"visible"});await page.waitForFunction(()=>Array.from(document.images).some(i=>i.alt.includes("trang 13")&&i.complete&&i.naturalWidth>0));await layout();
await page.getByRole("button",{name:"Từ mới",exact:true}).click();assert.equal(await page.locator('button[aria-label^="Nghe "]').count(),15);await play("Nghe 妈妈","word-7");await layout();
await page.getByRole("button",{name:"Ngữ âm",exact:true}).click();assert.equal(await page.locator("table tbody td button").count(),49);await play("Nghe ang","final-ang");await play("Nghe dong","syllable-dong");await layout();
await page.getByRole("button",{name:"Chú thích",exact:true}).click();await page.getByRole("heading",{name:"Nửa thanh ba · 半三声"}).waitFor();await layout();
await page.getByRole("button",{name:"Luyện tập",exact:true}).click();assert.equal(await page.locator("section > details").count(),8);await play("Nghe tā","drill-tones-0");
await page.getByText("2. 轻声 · Thanh nhẹ",{exact:true}).click();await play("Nghe māma","drill-neutral-0");
await page.getByText("3. 半三声 · Nửa thanh ba",{exact:true}).click();await play("Nghe hěn gāo","drill-half-0");
await page.getByText("4. 辨音辨调 · Phân biệt âm và thanh",{exact:true}).click();await play("Nghe bàngōng","drill-contrast-0");
await page.getByText("6. 回答问题 · Trả lời câu hỏi",{exact:true}).click();await page.getByRole("textbox",{name:"Nǐ máng ma?",exact:true}).fill("很忙");await page.getByRole("button",{name:"Xem câu trả lời mẫu"}).first().click();
await page.getByText("8. 写汉字 · Tập viết chữ Hán",{exact:true}).click();const canvas=page.locator("canvas");await canvas.scrollIntoViewIfNeeded();const box=await canvas.boundingBox();await page.mouse.move(box.x+40,box.y+40);await page.mouse.down();await page.mouse.move(box.x+100,box.y+100,{steps:5});await page.mouse.up();
assert.ok(await canvas.evaluate(c=>c.getContext("2d").getImageData(0,0,c.width,c.height).data.some(x=>x>0)));await page.getByRole("button",{name:"Xóa nét"}).click();assert.ok(await canvas.evaluate(c=>!c.getContext("2d").getImageData(0,0,c.width,c.height).data.some(x=>x>0)));
await page.getByRole("button",{name:"Kiểm tra",exact:true}).click();const n=await page.evaluate(()=>window.events.length);await page.getByRole("radio").first().check();await page.waitForFunction(n=>window.events.slice(n).some(x=>x.url.includes("?clip=word-")),n);await page.getByRole("button",{name:"Kiểm tra đáp án"}).click();await page.getByRole("button",{name:"Câu tiếp theo"}).click();await page.getByText("CÂU 2/18").waitFor();await layout();
for(const width of [768,1280]){await page.setViewportSize({width,height:850});for(const tab of ["Bài khóa","Từ mới","Ngữ âm","Chú thích","Luyện tập","Kiểm tra"]){await page.getByRole("button",{name:tab,exact:true}).click();await layout();}}
assert.deepEqual(errors,[]);
console.log("PASS 171 clip ranges, 6 scans, 4 reading lines, 14 words, 49 matrix cells, 8 exercise groups, canvas, quiz audio, 3 viewport sizes");
}finally{await browser.close();}})().catch(e=>{console.error(e.message);process.exitCode=1});
