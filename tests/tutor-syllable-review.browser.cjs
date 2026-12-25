/* eslint-disable @typescript-eslint/no-require-imports */
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||"playwright");
const assert=require("node:assert/strict");
const base=process.env.TEST_APP_URL||"http://127.0.0.1:3107";
(async()=>{const browser=await chromium.launch({args:["--disable-gpu"]});try{
 const page=await browser.newPage({viewport:{width:360,height:850}}),posts=[],research=[],errors=[];
 page.on("request",r=>{if(r.method()==="POST"&&r.url().includes(":3108/recognize"))posts.push(r);if(r.url().includes("/api/local-phoenix/"))research.push(r);});
 page.on("pageerror",e=>errors.push(e.message));
 await page.addInitScript(()=>{window.testClip="line-0";Object.defineProperty(navigator.mediaDevices,"getUserMedia",{value:async()=>{const ctx=new AudioContext();await ctx.resume();const r=await fetch("/api/local-textbook-audio/hanyu/v1/l2?clip="+window.testClip),a=await ctx.decodeAudioData(await r.arrayBuffer()),s=ctx.createBufferSource(),d=ctx.createMediaStreamDestination();s.buffer=a;s.connect(d);s.start(ctx.currentTime+.5);s.onended=()=>s.disconnect();return d.stream;}});});
 await page.goto(base+"/learn/studio/pronunciation");
 await page.getByRole("button",{name:/06 ·.*Thanh nhẹ/}).click();await page.getByRole("button",{name:"Bắt đầu luyện tai"}).click();
 for(let i=0;i<6;i++){
 const src=await page.locator("audio").getAttribute("src"),n=Math.floor(Number(new URL(src,base).searchParams.get("clip").split("-").at(-1))/4)+1;
 await page.getByRole("button",{name:"Nghe mẫu",exact:true}).click();await page.waitForFunction(()=>document.querySelector("audio")?.ended);
 await page.getByRole("button",{name:n+" + nhẹ",exact:true}).click();await page.getByRole("button",{name:i===5?"Sang luyện nói":"Câu tiếp",exact:true}).click();}
 await page.getByRole("button",{name:/Sang vận dụng/}).click();
 const capture=async()=>{await page.getByRole("button",{name:"Bắt đầu thu âm"}).click();await page.getByText("Đang thu âm…",{exact:true}).waitFor();await page.waitForTimeout(2600);await page.getByRole("button",{name:"Dừng thu âm"}).click();await page.getByRole("button",{name:"Luyện từng âm tiết",exact:true}).waitFor();};
 const analyze=async()=>{await page.getByRole("button",{name:"Luyện từng âm tiết",exact:true}).click();await page.getByRole("button",{name:"Chuẩn bị bản thu"}).click();await page.getByRole("button",{name:"Phân tích bản thu",exact:true}).waitFor();const before=posts.length;await page.getByRole("button",{name:"Phân tích bản thu",exact:true}).click();await page.waitForFunction(()=>document.body.innerText.includes("Nhận dạng khớp câu mẫu")||document.body.innerText.includes("Nhận dạng khác câu mẫu"),{},{timeout:30000});assert.equal(posts.length,before+1);};
 await capture();assert.equal(posts.length,0);await analyze();await page.getByText("Nhận dạng khớp câu mẫu",{exact:true}).waitFor();
 const segment=page.getByLabel("Nghe lại âm tiết đã chọn");await segment.waitFor({timeout:90000});const src=await segment.getAttribute("src");await page.getByRole("button",{name:/^忙/}).click();assert.notEqual(await segment.getAttribute("src"),src);await segment.evaluate(a=>a.play());await page.waitForFunction(()=>document.querySelector('audio[aria-label="Nghe lại âm tiết đã chọn"]')?.ended);
 for(const w of [360,768,1280]){await page.setViewportSize({width:w,height:850});assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));}
 await page.getByRole("button",{name:"Đóng luyện từng âm tiết"}).click();assert.equal(await segment.count(),0);await page.getByRole("button",{name:"Xóa bản thu"}).click();assert.equal(await page.locator('audio[src^="blob:"]').count(),0);
 await page.evaluate(()=>window.testClip="line-1");await capture();assert.equal(posts.length,1);await analyze();await page.getByText("Nhận dạng khác câu mẫu",{exact:true}).waitFor();assert.equal(await segment.count(),0);assert.equal(await page.getByRole("heading",{name:"Nghe từng âm tiết"}).count(),0);assert.equal(research.length,0);
 await page.getByRole("button",{name:"Xóa bản thu"}).click();assert.equal(await page.locator('audio[src^="blob:"]').count(),0);
 assert.deepEqual(errors,[]);console.log("PASS tutor syllable review: real local ASR, same-take match, segment selection and playback, mismatch denial, cleanup, no research load");
 }finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1});
