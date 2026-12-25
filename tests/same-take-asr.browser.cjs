/* eslint-disable @typescript-eslint/no-require-imports */
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||"playwright");
const assert=require("node:assert/strict");
const base=process.env.TEST_APP_URL||"http://127.0.0.1:3107",endpoint="http://127.0.0.1:3108/recognize";
(async()=>{const browser=await chromium.launch();try{
 const page=await browser.newPage({viewport:{width:360,height:850}}),errors=[],posts=[];
 page.on("pageerror",e=>errors.push(e.message));
 page.on("request",r=>{if(r.method()==="POST"&&r.url()===endpoint)posts.push(r);});
 await page.addInitScript(()=>{
  Object.defineProperty(navigator.mediaDevices,"getUserMedia",{value:async()=>{
   const ctx=new AudioContext();await ctx.resume();
   const response=await fetch("/api/local-textbook-audio/hanyu/v1/l2?clip=line-0");if(!response.ok)throw Error("sample unavailable");
   const audio=await ctx.decodeAudioData(await response.arrayBuffer()),source=ctx.createBufferSource(),destination=ctx.createMediaStreamDestination();
   source.buffer=audio;source.connect(destination);source.start(ctx.currentTime+.5);
   source.onended=()=>{source.disconnect();};return destination.stream;
  }});
 });
 await page.goto(base+"/learn/studio/pronunciation/developer");await page.getByText("Công cụ nâng cao",{exact:true}).click();await page.getByRole("button",{name:"Phân tích bản thu",exact:true}).click();
 const capture=async()=>{
  await page.getByRole("button",{name:"Bắt đầu thu âm"}).click();
  await page.getByText("Đang thu âm…",{exact:true}).waitFor();
  await page.waitForTimeout(2300);await page.getByRole("button",{name:"Dừng thu âm"}).click();
  await page.locator('audio[aria-label="Nghe lại bản thu của bạn"]').waitFor();
 };
 await capture();assert.equal(posts.length,0,"no ASR upload before explicit click");
 const button=page.getByRole("button",{name:"Đối chiếu bản thu bằng Zipformer"});
 await button.click();await page.getByText("Văn bản khớp câu mẫu",{exact:true}).waitFor({timeout:15000});
 assert.equal(posts.length,1);const first=posts[0];assert.equal(first.headers()["content-type"],"audio/wav");assert.ok(first.postDataBuffer().subarray(0,4).equals(Buffer.from("RIFF")));
 const firstBody=first.postDataBuffer();assert.equal(firstBody.readUInt32LE(24),16000);
 console.log("MATCH "+await page.locator("section").filter({has:page.getByRole("heading",{name:"Đối chiếu nội dung bản thu này"})}).innerText());
 await page.getByRole("button",{name:/^Câu 4: 不太难/}).click();assert.equal(await page.getByText("Văn bản khớp câu mẫu",{exact:true}).count(),0);
 await capture();assert.equal(posts.length,1);
 await button.click();await page.getByText("Văn bản khác câu mẫu",{exact:true}).waitFor({timeout:15000});assert.equal(posts.length,2);await page.getByText(/Tạm ẩn căn chỉnh theo câu mẫu/).waitFor();assert.equal(await page.getByRole("button",{name:"Căn chỉnh từng âm tiết"}).count(),0);
 console.log("MISMATCH "+await page.locator("section").filter({has:page.getByRole("heading",{name:"Đối chiếu nội dung bản thu này"})}).innerText());
 for(const width of [360,768,1280]){await page.setViewportSize({width,height:850});assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));}
 await page.getByRole("button",{name:"Xóa bản thu"}).click();assert.equal(await button.count(),0);
 const request=page.request,headers={"Origin":base,"Content-Type":"audio/wav","X-Local-ASR":"1"};
 for(const [h,expected] of [[{...headers,Origin:"https://untrusted.example"},403],[{"Content-Type":"audio/wav","X-Local-ASR":"1"},403],[{...headers,"X-Local-ASR":"0"},403],[{...headers,"X-Forwarded-For":"127.0.0.1"},403],[{...headers,"Content-Type":"application/json"},415]]){
  const r=await request.post(endpoint,{headers:h,data:firstBody});assert.equal(r.status(),expected);if(expected===403)assert.equal(r.headers()["access-control-allow-origin"],undefined);
 }
 const silence=Buffer.from(firstBody);silence.fill(0,44);assert.equal((await request.post(endpoint,{headers,data:silence})).status(),422);
 const bad=Buffer.from(firstBody);bad.write("NOPE");assert.equal((await request.post(endpoint,{headers,data:bad})).status(),422);
 assert.equal((await request.post(endpoint,{headers,data:Buffer.alloc(256046)})).status(),413);
 assert.equal((await request.get(endpoint)).status(),404);
 await page.route(endpoint,r=>r.abort());await capture();await button.click();await page.getByText(/Không kết nối được bộ nhận dạng local/).waitFor();await page.getByText(/Tạm ẩn căn chỉnh vì chưa có văn bản/).waitFor();assert.equal(await page.getByRole("button",{name:"Căn chỉnh từng âm tiết"}).count(),0);
 await page.unroute(endpoint);await page.route(endpoint,r=>r.fulfill({status:200,contentType:"application/json",body:JSON.stringify({transcript:"",decodeMs:30,backend:"zipformer-int8",scoringAllowed:false}),headers:{"Access-Control-Allow-Origin":base}}));await button.click();await page.getByText("Chưa nhận dạng được nội dung",{exact:true}).waitFor();assert.equal(await page.getByRole("button",{name:"Căn chỉnh từng âm tiết"}).count(),0);
 await page.unroute(endpoint);await page.route(endpoint,r=>r.fulfill({status:200,contentType:"application/json",body:JSON.stringify({transcript:"不太难",decodeMs:30,backend:"zipformer-int8",scoringAllowed:false}),headers:{"Access-Control-Allow-Origin":base}}));await button.click();await page.getByText("Văn bản khớp câu mẫu",{exact:true}).waitFor();await page.getByRole("button",{name:"Căn chỉnh từng âm tiết"}).waitFor();
 assert.deepEqual(errors,[]);
 console.log("PASS same-take native ASR: real match and different, opt-in, resampled WAV, request guards, silence, malformed/oversized body, no cloud fallback, responsive, take deletion");
 }finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1});
