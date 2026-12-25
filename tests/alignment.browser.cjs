/* eslint-disable @typescript-eslint/no-require-imports */
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||"playwright");
const assert=require("node:assert/strict");
(async()=>{const browser=await chromium.launch();try{
 const page=await browser.newPage({viewport:{width:360,height:850}});
 const base=process.env.TEST_APP_URL||"http://127.0.0.1:3107";
 await page.goto(base+"/learn/studio/pronunciation/developer");await page.getByRole("heading",{name:"Luyện phát âm"}).waitFor();
 const result=await page.evaluate(async()=>{
  const ctx=new AudioContext();
  try{
   const response=await fetch("/api/local-textbook-audio/hanyu/v1/l2?clip=line-0");if(!response.ok)throw Error("source unavailable");
   const decoded=await ctx.decodeAudioData(await response.arrayBuffer());
   const worker=new Worker("/audio/local-alignment.worker.js");
   try{return await new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(Error("WASM timeout")),90000);worker.onmessage=e=>{clearTimeout(timer);resolve(e.data)};worker.onerror=e=>{clearTimeout(timer);reject(Error(e.message))};worker.postMessage({samples:decoded.getChannelData(0),rate:decoded.sampleRate,target:"你忙吗"});});}finally{worker.terminate();}
  }finally{await ctx.close();}
 });
 assert.equal(result.ok,true,JSON.stringify(result));const words=result.tiers.find(t=>t.name==="words").intervals.filter(i=>i.text);assert.equal(words.map(i=>i.text).join(""),"你忙吗");assert.ok(words.every(i=>i.end>i.start&&i.start>=0&&i.end<=result.duration+.025));console.log(JSON.stringify({duration:result.duration,words,elapsedMs:result.elapsedMs,totalMs:result.totalMs}));
 const forbidden=await page.request.get(base+"/api/local-alignment/not-allowed.txt");assert.equal(forbidden.status(),404);
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));console.log("PASS real WASM alignment; model assets restricted; mobile page layout");
 }finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
