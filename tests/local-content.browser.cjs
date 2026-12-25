/* eslint-disable @typescript-eslint/no-require-imports */
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||"playwright");
const assert=require("node:assert/strict");
const base=process.env.TEST_APP_URL||"http://127.0.0.1:3107";
(async()=>{const browser=await chromium.launch();try{
 const page=await browser.newPage({viewport:{width:360,height:850}});
 await page.addInitScript(()=>{
  window.calls={available:0,install:0,start:0,abort:0};window.pack="downloadable";window.transcript="你忙吗";window.deferResult=false;
  class Fake{
   processLocally=false;
   static async available(o){if(!o.processLocally||o.langs[0]!=="zh-CN")throw Error("not local");window.calls.available++;return window.pack;}
   static async install(o){if(!o.processLocally)throw Error("not local");window.calls.install++;window.pack="available";return true;}
   start(){if(!this.processLocally||this.lang!=="zh-CN")throw Error("not local");window.calls.start++;window.activeRec=this;if(!window.deferResult)setTimeout(()=>{this.onresult?.({results:[[{transcript:window.transcript}]]});this.onend?.();},50);}
   abort(){window.calls.abort++;}
  }
  Object.defineProperty(Fake.prototype,"processLocally",{writable:true,value:false});
  window.SpeechRecognition=Fake;
 });
 const errors=[];page.on("pageerror",e=>errors.push(e.message));
 await page.goto(base+"/learn/studio/pronunciation/developer");await page.getByText("Công cụ nâng cao",{exact:true}).click();await page.getByRole("button",{name:"Phân tích bản thu",exact:true}).click();await page.getByText("Hướng dẫn phát âm",{exact:true}).click();await page.getByRole("heading",{name:"Phân tích từng âm tiết"}).waitFor();
 await page.getByText("Tra cấu tạo âm tiết Pinyin",{exact:true}).click();await page.getByLabel("Pinyin",{exact:true}).fill("shui3");await page.getByRole("button",{name:"Phân tích Pinyin"}).click();await page.getByText("uei",{exact:true}).waitFor();
 await page.getByRole("button",{name:"Đối chiếu nội dung",exact:true}).click();assert.equal(await page.getByRole("button",{name:"Bắt đầu thu âm"}).count(),0);
 assert.equal(await page.evaluate(()=>window.calls.available),0);
 await page.getByRole("button",{name:"Kiểm tra hỗ trợ local"}).click();await page.getByRole("button",{name:"Cài gói tiếng Trung"}).waitFor();assert.equal(await page.evaluate(()=>window.calls.install),0);
 await page.getByRole("button",{name:"Cài gói tiếng Trung"}).click();await page.getByRole("button",{name:"Nói để đối chiếu"}).waitFor();assert.equal(await page.evaluate(()=>window.calls.install),1);
 await page.getByRole("button",{name:"Nói để đối chiếu"}).click();await page.getByText("Văn bản nhận dạng khớp câu mẫu.",{exact:true}).waitFor();
 await page.evaluate(()=>{window.transcript="不太难";});await page.getByRole("button",{name:"Nói để đối chiếu"}).click();await page.getByText(/Văn bản nhận dạng khác câu mẫu/).waitFor();
 await page.evaluate(()=>{window.deferResult=true;});await page.getByRole("button",{name:"Nói để đối chiếu"}).click();await page.getByRole("button",{name:"Dừng nhận dạng local"}).waitFor();
 await page.getByRole("button",{name:"Phân tích bản thu"}).click();assert.equal(await page.evaluate(()=>window.activeRec.onresult),null);await page.getByRole("button",{name:"Bắt đầu thu âm"}).waitFor();
 await page.evaluate(()=>{window.pack="unavailable";});await page.getByRole("button",{name:"Đối chiếu nội dung",exact:true}).click();await page.getByRole("button",{name:"Kiểm tra hỗ trợ local"}).click();await page.getByText(/Không có gói nhận dạng tiếng Trung phù hợp/).waitFor();assert.equal(await page.getByRole("button",{name:"Nói để đối chiếu"}).count(),0);assert.equal(await page.evaluate(()=>window.calls.start),3);
 for(const width of [360,768,1280]){await page.setViewportSize({width,height:850});assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),"no overflow "+width);}
 assert.deepEqual(errors,[]);
 // Native ASR availability is a separate device-specific smoke test; this suite mocks the browser API.
 console.log("PASS Pinyin inspector, mocked local-ASR gate, explicit pack install, match/different, cancellation, no cloud fallback, responsive");
 }finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1});
