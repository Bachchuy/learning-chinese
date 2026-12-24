/* eslint-disable @typescript-eslint/no-require-imports */
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||"playwright");
const assert=require("node:assert/strict");
const base=process.env.TEST_APP_URL||"http://127.0.0.1:3107";
(async()=>{const browser=await chromium.launch({args:["--disable-gpu"]});try{
 const page=await browser.newPage({viewport:{width:360,height:850}}),errors=[],posts=[];
 page.on("pageerror",e=>errors.push(e.message));page.on("request",r=>{if(r.method()==="POST"&&r.url().includes(":3109/"))posts.push(r.url());});
 await page.addInitScript(()=>{Object.defineProperty(navigator.mediaDevices,"getUserMedia",{value:async()=>{const ctx=new AudioContext();await ctx.resume();const r=await fetch("/api/local-textbook-audio/hanyu/v1/l2?clip=line-0");const a=await ctx.decodeAudioData(await r.arrayBuffer()),s=ctx.createBufferSource(),d=ctx.createMediaStreamDestination();s.buffer=a;s.connect(d);s.start(ctx.currentTime+.3);s.onended=()=>{s.disconnect();void ctx.close();};return d.stream;}});});
 await page.goto(base+"/learn/studio/pronunciation/developer");await page.getByRole("heading",{name:"Luyện phát âm",exact:true}).waitFor();await page.getByText("Công cụ nâng cao",{exact:true}).click();await page.getByRole("button",{name:"Chấm thử thanh điệu",exact:true}).click();await page.getByText("Công cụ nâng cao",{exact:true}).click();
 const recorder=page.getByRole("region",{name:"Đọc theo và xem kết quả"}),panel=page.getByRole("region",{name:"ToneScore thử nghiệm"});
 assert.equal(await page.getByRole("button",{name:"Chuẩn bị bộ phân tích"}).count(),0);
 assert.equal(await page.getByRole("group",{name:"Chế độ luyện"}).isVisible(),false);
 const positions=[];
 for(const width of [360,768,1280]){
  await page.setViewportSize({width,height:850});assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  const rect=await recorder.getByRole("button",{name:"Bắt đầu thu âm"}).boundingBox();assert.ok(rect&&rect.y+rect.height<=850,"capture must be above fold "+width);positions.push({width,captureBottom:Math.round(rect.y+rect.height)});
 }
 const capture=async()=>{await recorder.getByRole("button",{name:"Bắt đầu thu âm"}).click();await page.getByText("Đang thu âm…",{exact:true}).waitFor();await page.waitForTimeout(2400);await recorder.getByRole("button",{name:"Dừng thu âm"}).click();await recorder.getByRole("button",{name:"Nhận diện và chấm thử"}).waitFor();};
 await capture();assert.equal(posts.length,0);assert.equal(await page.getByRole("button",{name:"Xem đường cao độ"}).count(),0);
 const response=page.waitForResponse(r=>r.url().includes(":3109/tone-score")&&r.request().method()==="POST",{timeout:40000});
 await recorder.getByRole("button",{name:"Nhận diện và chấm thử"}).click();const res=await response;assert.equal(res.status(),200);const data=await res.json();assert.equal(data.scoringAllowed,false);assert.equal(data.releaseAllowed,false);assert.equal(data.eligible,data.total);assert.equal(typeof data.experimentalToneIndex,"number");await panel.getByText("Chỉ số thanh điệu thử nghiệm",{exact:true}).waitFor();
 assert.equal(posts.length,1);assert.equal(await recorder.getByRole("button",{name:"Nhận diện và chấm thử"}).count(),0);
 for(const width of [360,768,1280]){await page.setViewportSize({width,height:850});assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));}
 await recorder.getByRole("button",{name:"Xóa bản thu"}).click();assert.equal(await panel.count(),0);
 await page.getByRole("button",{name:/Câu 4:/}).click();await capture();await recorder.getByRole("button",{name:"Nhận diện và chấm thử"}).click();await page.getByText("Câu nhận diện khác câu mẫu. Hãy nghe và thu lại.",{exact:true}).waitFor({timeout:20000});assert.equal(posts.length,1,"mismatch denies score");
 await page.getByRole("button",{name:/Câu 1:/}).click();await capture();await page.route("http://127.0.0.1:3109/**",r=>r.abort());await recorder.getByRole("button",{name:"Nhận diện và chấm thử"}).click();await page.getByText("Đã nhận diện nội dung nhưng bộ chấm thử chưa sẵn sàng.",{exact:true}).waitFor({timeout:35000});await recorder.getByRole("button",{name:"Thử lại phân tích"}).waitFor();await page.unroute("http://127.0.0.1:3109/**");
 await page.goto(base+"/learn/studio/pronunciation/practice");await recorder.getByRole("button",{name:"Bắt đầu thu âm"}).click();await page.getByText("Đang thu âm…",{exact:true}).waitFor();await page.waitForTimeout(2400);await recorder.getByRole("button",{name:"Dừng thu âm"}).click();await recorder.getByRole("button",{name:"Phân tích bản thu",exact:true}).click();await page.getByText("Nhận dạng khớp câu mẫu",{exact:true}).waitFor({timeout:20000});assert.equal(await panel.count(),0);assert.equal(posts.length,2);assert.deepEqual(errors,[]);
 console.log("CAPTURE ABOVE FOLD "+JSON.stringify(positions));
 console.log(JSON.stringify({index:data.experimentalToneIndex,eligible:data.eligible,total:data.total,elapsedMs:data.elapsedMs,scoreRequests:posts.length,flags:[data.scoringAllowed,data.releaseAllowed]}));
 console.log("PASS default score journey, one explicit analysis click, mismatch, score failure, ordinary learner excluded, reset and responsive");
 }finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1});
