/* eslint-disable @typescript-eslint/no-require-imports -- local-only Playwright verification */
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||"playwright");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const manifest=JSON.parse(fs.readFileSync("src/core/curriculum/lesson-one-audio.json","utf8"));
const base=process.env.TEST_APP_URL||"http://127.0.0.1:3107";
const endpoint=base+"/api/local-textbook-audio/hanyu/v1/l1";
if(!["localhost","127.0.0.1"].includes(new URL(base).hostname))throw Error("Local app only");
(async()=>{const browser=await chromium.launch({headless:true});try{
 const page=await browser.newPage({viewport:{width:360,height:850}});
 for(const [clip,span] of Object.entries(manifest)){
  assert.ok(span.end>span.start);
  const response=await page.request.get(endpoint+"?clip="+clip,{headers:{Range:"bytes=0-999"}});
  assert.equal(response.status(),206,clip);assert.equal((await response.body()).length,1000);
 }
 assert.equal((await page.request.get(endpoint)).status(),404);
 assert.equal((await page.request.get(endpoint+"?clip=../l1")).status(),404);
 assert.equal((await page.request.get(endpoint+"?clip=reading",{headers:{"sec-fetch-site":"cross-site"}})).status(),404);
 assert.equal((await page.request.get(endpoint+"?clip=reading",{headers:{Range:"bytes=99999999-"}})).status(),416);
 await page.addInitScript(()=>{
  window.__clips=[];
  const Native=window.Audio;
  window.Audio=function(...args){const a=new Native(...args);a.addEventListener("playing",()=>window.__clips.push({url:a.currentSrc,duration:a.duration,rate:a.playbackRate,loop:a.loop}));return a;};
 });
 await page.goto(base+"/learn/hanyu/1");
 await page.getByRole("button",{name:"Tiếp tục"}).click();
 await page.getByRole("heading",{name:"Bài khóa · Xin chào"}).waitFor();
 await page.getByRole("button",{name:"Nghe cả bài khóa"}).waitFor();
 async function play(label,clip,rate=1){
  const count=await page.evaluate(()=>window.__clips.length);
  await page.getByRole("button",{name:label,exact:true}).click();
  await page.waitForFunction(({count,clip,rate})=>window.__clips.slice(count).some(x=>x.url.endsWith("?clip="+clip)&&x.rate===rate),{count,clip,rate});
  const info=await page.evaluate(()=>window.__clips.at(-1));assert.ok(Math.abs(info.duration-(manifest[clip].end-manifest[clip].start))<.15,clip);
  if(info.duration<8)await page.getByText("Đã phát xong.",{exact:true}).waitFor({timeout:15000});
 }
 await play("Nghe cả bài khóa","reading");
 await play("Nghe vai A","reading-a");
 await page.getByRole("button",{name:"Thường 1×"}).click();
 await play("Nghe vai B","reading-b",.75);
 await page.getByRole("button",{name:"Chậm 0,75×"}).click();
 await page.getByRole("button",{name:"Tiếp tục"}).click();
 await page.getByRole("heading",{name:"Từ mới · 生词"}).waitFor();
 await play("Nghe 一","v-yi"); await play("Nghe 女","v-nv");
 await page.getByRole("button",{name:"Tiếp tục"}).click();
 await page.getByRole("heading",{name:"Ngữ âm · 语音"}).waitFor();
 await play("Nghe thanh 3","original-tone3");
 assert.equal(await page.locator("table tbody td button").count(),86);
 await play("Nghe thanh mẫu b","initial-b");
 await play("Nghe vận mẫu ü","final-v");
 await play("Nghe ba","syllable-ba");
 await play("Nghe nü","syllable-nv");
 await play("Nghe hàng b","combine-b");
 await page.getByRole("button",{name:"Nghe vận mẫu",exact:true}).click();
 await page.getByRole("button",{name:"Sang tập viết",exact:true}).click();await page.getByRole("button",{name:"Bắt đầu kiểm tra"}).click();
 await page.getByText("Luyện nghe theo giáo trình (trang 10)").click();
 await page.getByRole("button",{name:"Nghe luyện biến điệu"}).waitFor();
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+1));
 const before=await page.evaluate(()=>window.__clips.length);
 await page.getByRole("radio").nth(1).check();
 await page.waitForFunction(n=>window.__clips.slice(n).some(x=>x.url.endsWith("?clip=tone-2-a")),before);
 assert.equal(await page.getByRole("radio").nth(1).isChecked(),true);
 assert.ok(await page.getByText("CÂU 1/24",{exact:true}).count());

 console.log("PASS "+Object.keys(manifest).length+" private clip ranges; reading, word, tone and combination playback; rate; traversal/cross-site/invalid range rejection; mobile layout");
}finally{await browser.close()}})().catch(e=>{console.error(e.message);process.exitCode=1});
