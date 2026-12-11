/* eslint-disable @typescript-eslint/no-require-imports */
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||"playwright");
const assert=require("node:assert/strict");
const base=process.env.TEST_APP_URL||"http://127.0.0.1:3107";
(async()=>{const browser=await chromium.launch({args:["--use-fake-device-for-media-stream","--use-fake-ui-for-media-stream"]});try{
 const context=await browser.newContext({permissions:["microphone"],viewport:{width:360,height:850}});
 // Mock only the external speech recognizer. Real MediaRecorder uses the browser's synthetic microphone.
 await context.addInitScript(()=>{window.SpeechRecognition=class{start(){setTimeout(()=>{this.onresult?.({results:[[{transcript:"很忙"}]]});this.onend?.();},100)}abort(){this.onend?.()}}});
 const page=await context.newPage(),errors=[];page.on("pageerror",e=>errors.push(e.message));
 await page.goto(base+"/learn/studio/speaking");await page.getByRole("heading",{name:"Nói để giao tiếp"}).waitFor();
 for(const width of [360,768,1280]){await page.setViewportSize({width,height:850});assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),"no overflow "+width);}
 await page.getByRole("button",{name:"Đến lượt tôi"}).click();await page.getByText("Hãy nói: Rất bận.",{exact:true}).waitFor();
 assert.ok(await page.getByRole("button",{name:"Lượt tiếp theo"}).isDisabled());
 await page.getByRole("button",{name:"Nhận dạng nội dung",exact:true}).click();
 assert.ok(await page.getByRole("button",{name:"Nói để nhận dạng"}).isDisabled());
 await page.getByRole("checkbox").check();await page.getByRole("button",{name:"Nói để nhận dạng"}).click();
 await page.getByText("Nhận dạng khớp câu mẫu.",{exact:true}).waitFor();await page.getByRole("button",{name:"Lượt tiếp theo"}).click();
 await page.reload();await page.getByText("LƯỢT CỦA BẠN HỌC",{exact:true}).waitFor();
 await page.getByRole("button",{name:"Đến lượt tôi"}).click();await page.getByText("Hãy nói: Không khó lắm.",{exact:true}).waitFor();
 await page.getByRole("button",{name:"Bắt đầu thu âm"}).click();await page.getByText("Đang thu âm…",{exact:true}).waitFor();await page.waitForTimeout(1000);await page.getByRole("button",{name:"Dừng thu âm"}).click();
 const recorded=page.locator('audio[src^="blob:"]');await recorded.waitFor();await recorded.evaluate(a=>a.play());await page.getByRole("button",{name:"Đã nghe lại và tự đối chiếu"}).click();
 await page.getByRole("button",{name:"Lượt tiếp theo"}).click();await page.getByRole("heading",{name:"Đã đến cuối hội thoại"}).waitFor();
 await page.getByRole("button",{name:"Luyện thanh điệu"}).click();await page.getByRole("button",{name:"Bắt đầu thu âm"}).click();await page.getByText("Đang thu âm…",{exact:true}).waitFor();await page.waitForTimeout(1000);await page.getByRole("button",{name:"Dừng thu âm"}).click();
 const wav=await page.locator('audio[src^="blob:"]').evaluate(async a=>{const b=await (await fetch(a.src)).arrayBuffer();const v=new DataView(b);return {riff:String.fromCharCode(...new Uint8Array(b,0,4)),format:v.getUint16(20,true),rate:v.getUint32(24,true),bits:v.getUint16(34,true),size:v.getUint32(40,true)};});assert.equal(wav.riff,"RIFF");assert.equal(wav.format,1);assert.equal(wav.bits,16);assert.ok(wav.size>0&&wav.size<=wav.rate*16);await page.getByRole("img",{name:"Dạng sóng bản thu PCM"}).waitFor();
 const pitchWorker=page.waitForEvent("worker");await page.getByRole("button",{name:"Xem đường cao độ"}).click();await pitchWorker;await page.getByRole("button",{name:"Xem F0 tuyệt đối (Hz)"}).waitFor({timeout:45000});await page.getByText(/F0 trung vị:/).first().waitFor();
 await page.getByRole("button",{name:"Xóa bản thu"}).click();assert.equal(await page.locator('audio[src^="blob:"]').count(),0);
 assert.equal(errors.length,0,errors.join("\n"));console.log("PASS speaking: responsive, opt-in mocked ASR, turn resume, real MediaRecorder with synthetic mic, AudioWorklet PCM WAV, off-thread pitch result and deletion");
 }finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
