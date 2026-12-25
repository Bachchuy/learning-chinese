/* eslint-disable @typescript-eslint/no-require-imports */
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||"playwright");
const assert=require("node:assert/strict");
const url=(process.env.TEST_APP_URL||"http://127.0.0.1:3107")+"/learn/studio/pronunciation/practice";
(async()=>{const browser=await chromium.launch({args:["--disable-gpu"]});try{
 const page=await browser.newPage({viewport:{width:360,height:850}}),errors=[],posts=[],research=[],external=[];
 page.on("pageerror",e=>errors.push(e.message));page.on("request",r=>{if(r.url().includes(":3108/recognize"))posts.push(r);if(r.url().includes("/api/local-phoenix/"))research.push(r);if(!/^http:\/\/(127\.0\.0\.1|localhost):310[78]\//.test(r.url())&&!r.url().startsWith("blob:")&&r.method()==="POST")external.push(r.url());});
 await page.addInitScript(()=>{Object.defineProperty(navigator.mediaDevices,"getUserMedia",{value:async()=>{const ctx=new AudioContext();await ctx.resume();const r=await fetch("/api/local-textbook-audio/hanyu/v1/l2?clip=line-0");const a=await ctx.decodeAudioData(await r.arrayBuffer()),s=ctx.createBufferSource(),d=ctx.createMediaStreamDestination();s.buffer=a;s.connect(d);s.start(ctx.currentTime+.3);s.onended=()=>{s.disconnect();void ctx.close();};return d.stream;}});});
 await page.goto(url);await page.getByRole("heading",{name:"Luyện phát âm",exact:true}).waitFor();
 const capture=async()=>{await page.getByRole("button",{name:"Bắt đầu thu âm"}).click();await page.getByText("Đang thu âm…",{exact:true}).waitFor();assert.ok(await page.getByRole("button",{name:"Nghe chậm"}).isDisabled());assert.ok(await page.getByRole("button",{name:/Câu 2:/}).isDisabled());await page.waitForTimeout(2400);await page.getByRole("button",{name:"Dừng thu âm"}).click();await page.getByRole("button",{name:"Chi tiết phát âm"}).waitFor();assert.equal(await page.getByRole("button",{name:"Chi tiết phát âm"}).getAttribute("aria-expanded"),"false");assert.equal(await page.getByRole("button",{name:"Xem đường cao độ"}).count(),0);};
 await capture();assert.equal(posts.length,0);
 await page.getByRole("button",{name:"Nghe mẫu",exact:true}).click();
 const user=page.getByLabel("Nghe lại bản thu của bạn");
 await user.evaluate(a=>a.play());assert.ok(await page.locator('audio[src*="line-0"]').evaluate(a=>a.paused));
 await page.getByRole("button",{name:"Chi tiết phát âm"}).click();const started=Date.now();await page.getByRole("button",{name:"Xem đường cao độ"}).click();
 await page.getByRole("img",{name:"Giọng của bạn – cao độ theo thời gian"}).waitFor({timeout:60000});
 await page.getByRole("img",{name:"Bản thu mẫu – cao độ theo thời gian"}).waitFor({timeout:60000});
 const elapsed=Date.now()-started;assert.equal(posts.length,0);
 await page.route("http://127.0.0.1:3108/recognize",r=>r.abort());
 await page.getByRole("button",{name:"Phân tích bản thu",exact:true}).click();
 await page.getByText("Bộ phân tích chưa sẵn sàng. Hãy thử lại hoặc nghe bản thu.",{exact:true}).waitFor({timeout:20000});
 assert.equal(await page.getByRole("heading",{name:"Nghe từng âm tiết"}).count(),0);assert.equal(await page.getByRole("img",{name:"Giọng của bạn – cao độ theo thời gian"}).count(),1);await page.getByRole("button",{name:"Chi tiết phát âm"}).click();assert.equal(await page.getByRole("img",{name:"Giọng của bạn – cao độ theo thời gian"}).count(),0);
 for(const width of [360,768,1280]){await page.setViewportSize({width,height:850});assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));}
 await page.getByRole("button",{name:"Xóa bản thu"}).click();assert.equal(await page.locator('audio[src^="blob:"]').count(),0);assert.equal(await page.getByRole("img",{name:"Giọng của bạn – cao độ theo thời gian"}).count(),0);
 await capture();assert.equal(await page.getByRole("img",{name:"Giọng của bạn – cao độ theo thời gian"}).count(),0);
 await page.getByRole("button",{name:/Câu 2:/}).click();assert.equal(await page.locator('audio[src^="blob:"]').count(),0);assert.deepEqual(errors,[]);assert.deepEqual(external,[]);assert.equal(research.length,0);
 console.log(JSON.stringify({pitchComparisonElapsedMs:elapsed,asrPosts:posts.length,researchRequests:research.length,externalPosts:external.length,viewport:[360,768,1280]}));
 console.log("PASS capture lock, exclusive playback, independent pitch, unavailable ASR, reset/delete, navigation, privacy");
 }finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1});
