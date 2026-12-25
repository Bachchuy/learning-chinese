/* eslint-disable @typescript-eslint/no-require-imports */
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||"playwright");
const assert=require("node:assert/strict");
const base=process.env.TEST_APP_URL||"http://127.0.0.1:3107";
(async()=>{const browser=await chromium.launch();try{
 const page=await browser.newPage({viewport:{width:360,height:850}}),errors=[];
 page.on("pageerror",e=>errors.push(e.message));
 await page.goto(base+"/learn/studio/pronunciation/library");
 const summary=page.getByText("Khẩu hình · vị trí lưỡi và bật hơi",{exact:true});
 await summary.waitFor();await summary.focus();await page.keyboard.press("Enter");
 const group=page.getByRole("group",{name:"Nhóm âm luyện khẩu hình"});
 await group.waitFor();
 for(const [name,label] of [["z · c · s","Đầu lưỡi gần răng"],["zh · ch · sh","Đầu lưỡi nâng ra sau"],["j · q · x","Mặt trước lưỡi nâng"],["ü","Lưỡi trước, môi tròn"]]){
  const button=group.getByRole("button",{name,exact:true});
  await button.focus();await page.keyboard.press("Space");
  assert.equal(await button.getAttribute("aria-pressed"),"true");
  await page.getByRole("img",{name:"Sơ đồ giản lược: "+label}).waitFor();
  assert.equal(await group.locator('button[aria-pressed="true"]').count(),1);
  const size=await button.boundingBox();assert.ok(size.height>=44&&size.width>=44);
 }
 for(const width of [360,768,1280]){await page.setViewportSize({width,height:850});assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),"no overflow "+width);}
 await page.getByText("Tra cấu tạo âm tiết Pinyin",{exact:true}).click();
 await page.getByLabel("Pinyin",{exact:true}).fill("xue2");
 await page.getByRole("button",{name:"Phân tích Pinyin"}).click();
 const result=page.locator("form").filter({has:page.getByLabel("Pinyin",{exact:true})});
 await result.getByText(/Đầu lưỡi gần mặt sau răng dưới/).waitFor();
 await result.getByText(/Giữ lưỡi cao và ở phía trước/).waitFor();
 assert.deepEqual(errors,[]);
 console.log("PASS articulation: keyboard, four diagrams, exclusive selected state, 44px targets, responsive, Pinyin mapping, no page errors");
 }finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1});
