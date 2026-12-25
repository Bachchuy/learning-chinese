/* eslint-disable @typescript-eslint/no-require-imports */
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||"playwright");
const assert=require("node:assert/strict");
const base=process.env.TEST_APP_URL||"http://127.0.0.1:3107";
(async()=>{const browser=await chromium.launch();try{
 const page=await browser.newPage({viewport:{width:360,height:800}}),errors=[];
 page.on("pageerror",e=>errors.push(e.message));
 await page.goto(base+"/learn/studio/writing");await page.getByRole("heading",{name:"Viết để nhớ, viết để dùng"}).waitFor();
 for(const width of [360,768,1280]){await page.setViewportSize({width,height:850});assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),"no overflow "+width);}
 await page.getByLabel("Bài đang luyện").selectOption("hanyu/v1/l2");
 await page.getByLabel("Câu trả lời").fill("mang3");await page.getByRole("button",{name:"Kiểm tra",exact:true}).click();await page.getByText("Chưa khớp, hãy thử lại.",{exact:true}).waitFor();
 await page.getByLabel("Câu trả lời").fill("mang2");await page.getByRole("button",{name:"Kiểm tra",exact:true}).click();await page.getByText("Đã khớp đáp án không dùng gợi ý.",{exact:true}).waitFor();
 await page.reload();await page.getByText("Đã khớp đáp án không dùng gợi ý.",{exact:true}).waitFor();assert.equal(await page.getByLabel("Câu trả lời").inputValue(),"mang2");
 await page.getByRole("button",{name:"Gõ Hán tự",exact:true}).click();await page.getByLabel("Câu trả lời").fill("mang");await page.getByRole("button",{name:"忙",exact:true}).click();await page.getByRole("button",{name:"Kiểm tra",exact:true}).click();await page.getByText("Đã khớp đáp án không dùng gợi ý.",{exact:true}).waitFor();
 await page.getByRole("button",{name:"Ghép câu",exact:true}).click();for(const h of ["你","忙","吗"])await page.getByRole("button",{name:h,exact:true}).click();await page.getByRole("button",{name:"Kiểm tra",exact:true}).click();await page.getByText("Đã khớp đáp án không dùng gợi ý.",{exact:true}).waitFor();
 await page.getByLabel("Bài đang luyện").selectOption("hanyu/v1/l1");await page.getByRole("heading",{name:"Nhập Pinyin",exact:true}).waitFor();assert.equal(await page.getByLabel("Câu trả lời").inputValue(),"");
 await page.getByLabel("Bài đang luyện").selectOption("hanyu/v1/l2");await page.getByRole("heading",{name:"Ghép câu",exact:true}).waitFor();await page.getByText("Đã khớp đáp án không dùng gợi ý.",{exact:true}).waitFor();
 assert.equal(errors.length,0,errors.join("\n"));console.log("PASS writing: responsive, tone checking, IME candidate, ordering, reload and lesson isolation");
 }finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
