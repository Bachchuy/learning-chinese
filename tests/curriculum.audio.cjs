/* eslint-disable @typescript-eslint/no-require-imports -- standalone local playback test */
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||"playwright");
const assert=require("node:assert/strict");
const base=process.env.TEST_APP_URL||"http://127.0.0.1:3108";
if(!["localhost","127.0.0.1"].includes(new URL(base).hostname))throw Error("Local app only");
(async()=>{const browser=await chromium.launch({headless:true});try{
 const page=await browser.newPage({viewport:{width:360,height:850}});
 await page.addInitScript(()=>{
   window.__audioEvents=[];
   document.addEventListener("playing",e=>{const a=e.target;window.__audioEvents.push({src:a.currentSrc,rate:a.playbackRate});},true);
   const original=window.Audio;
   window.Audio=function(...args){const a=new original(...args);a.addEventListener("playing",()=>window.__audioEvents.push({src:a.currentSrc,rate:a.playbackRate}));return a;};
 });
 await page.goto(base+"/learn/hanyu/1");
 async function play(label,clip,rate=1){
   const before=await page.evaluate(()=>window.__audioEvents.length);
   await page.getByRole("button",{name:label,exact:true}).click();
   await page.waitForFunction(({before,clip,rate})=>window.__audioEvents.slice(before).some(e=>e.src.endsWith("/l1-native-v2/"+clip+".mp3")&&e.rate===rate),{before,clip,rate},{timeout:10000});
   await page.getByText("Đã phát xong.",{exact:true}).waitFor({timeout:10000});
   console.log("PASS playback",clip,rate);
 }
 await play("Nghe phát âm","nihao");
 await page.getByRole("button",{name:"Thường 1×",exact:true}).click();
 await play("Nghe phát âm","nihao",0.75);
 await page.getByRole("button",{name:"Chậm 0,75×",exact:true}).click();
 await page.getByRole("button",{name:"Tiếp tục"}).click();
 await page.getByRole("heading",{name:"Bài khóa · Xin chào"}).waitFor();
 await play("Nghe mẫu lời chào","nihao");
 await page.getByRole("button",{name:"Tiếp tục"}).click();
 for(let i=1;i<=4;i++)await play("Nghe thanh "+i,"tone"+i);
 await play("Nghe b / p","bp");
 for(const [label,clip] of [["d / t","dt"],["g / k","gk"]]){
  const button=page.getByRole("button",{name:"Nghe "+label,exact:true});
  if(await button.count()) await play("Nghe "+label,clip);
 }
 await page.getByRole("button",{name:"Tiếp tục"}).click();
 for(const [label,clip] of [["你","ni"],["好","hao"],["你好","nihao"],["白","bai"],["马","ma"]])await play("Nghe "+label,clip);
 const layout=await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+1);assert.ok(layout);
 console.log("PASS all clips and slow mode");
}finally{await browser.close()}})().catch(e=>{console.error(e.message);process.exitCode=1});
