/* eslint-disable @typescript-eslint/no-require-imports */
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||"playwright");
const assert=require("node:assert/strict");
(async()=>{const browser=await chromium.launch();try{
 const page=await browser.newPage({viewport:{width:360,height:850}}),base=process.env.TEST_APP_URL||"http://127.0.0.1:3107";
 const assets=[];page.on("request",r=>{if(r.url().includes("/api/local-alignment/"))assets.push(r.url());});
 await page.goto(base+"/learn/studio/pronunciation");await page.getByRole("heading",{name:"Phân tích từng âm tiết"}).waitFor();
 assert.equal(assets.length,0,"no model download before explicit request");
 await page.getByRole("button",{name:"Chuẩn bị bộ phân tích"}).click();await page.getByText("Bộ phân tích sẵn sàng",{exact:true}).waitFor({timeout:90000});
 const loaded=assets.length;assert.ok(loaded>=4);
 await page.getByRole("button",{name:"很忙",exact:true}).click();await page.getByText("Bộ phân tích sẵn sàng",{exact:true}).waitFor();assert.equal(assets.length,loaded,"switching prompt retains prepared worker");
 await page.getByRole("button",{name:"Giải phóng mô hình"}).click();await page.getByText("Chưa nạp bộ phân tích",{exact:true}).waitFor();
 const runs=await page.evaluate(async()=>{
  const ctx=new AudioContext(),w=new Worker("/audio/local-alignment.worker.js");
  try{const r=await fetch("/api/local-textbook-audio/hanyu/v1/l2?clip=line-0");const a=await ctx.decodeAudioData(await r.arrayBuffer()),out=[];
   for(let i=0;i<4;i++){const result=await new Promise((resolve,reject)=>{const t=setTimeout(()=>reject(Error("timeout")),90000);w.onmessage=e=>{clearTimeout(t);resolve(e.data)};w.onerror=e=>{clearTimeout(t);reject(Error(e.message))};w.postMessage({id:i,kind:"align",samples:a.getChannelData(0),rate:a.sampleRate,target:"你忙吗"});});out.push(result);}
   return out;
  }finally{w.terminate();await ctx.close();}
 });
 for(let i=0;i<runs.length;i++){const r=runs[i];assert.equal(r.ok,true);assert.equal(r.warm,i>0);assert.deepEqual(r.tiers,runs[0].tiers);}
 assert.equal(assets.length-loaded,4,"only one model fetch for four takes");
 console.log(JSON.stringify(runs.map(r=>({warm:r.warm,totalMs:r.totalMs,elapsedMs:r.elapsedMs}))));
 console.log("PASS opt-in load, prompt switch, manual release, four real alignments, no repeated asset downloads, equal boundaries");
 }finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1});
