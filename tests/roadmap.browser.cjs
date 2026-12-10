/* eslint-disable @typescript-eslint/no-require-imports */
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||"playwright");
const assert=require("node:assert/strict");
const base=process.env.TEST_APP_URL||"http://127.0.0.1:3107";
(async()=>{const browser=await chromium.launch();try{
 const page=await browser.newPage({viewport:{width:360,height:800}});
 const errors=[];page.on("pageerror",e=>errors.push(e.message));
 await page.goto(base+"/learn/hanyu");await page.getByRole("heading",{name:"Hành trình Hán ngữ"}).waitFor();
 for(const width of [360,768,1280]){await page.setViewportSize({width,height:900});assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth),"no page overflow "+width);}
 await page.getByRole("link",{name:"Bắt đầu học"}).click();
 await page.getByRole("button",{name:"Tiếp tục",exact:true}).click();
 await page.getByRole("heading",{name:"Bài khóa · Xin chào"}).waitFor();
 await page.reload();await page.getByRole("heading",{name:"Bài khóa · Xin chào"}).waitFor();
 await page.getByRole("link",{name:"Mục lục",exact:true}).click();
 await page.getByRole("link",{name:"Học tiếp",exact:false}).waitFor();
 await page.goto(base+"/learn/hanyu/2");await page.getByRole("button",{name:"Chú thích",exact:true}).click();
 await page.getByRole("heading",{name:"Câu miêu tả · 汉语不太难"}).waitFor();
 await page.reload();await page.getByRole("heading",{name:"Câu miêu tả · 汉语不太难"}).waitFor();
 assert.equal(errors.length,0,errors.join("\n"));
 console.log("PASS roadmap responsive 360/768/1280, resume after reload, grammar card");
 }finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
