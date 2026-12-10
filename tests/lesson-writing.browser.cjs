/* eslint-disable @typescript-eslint/no-require-imports -- standalone browser test */
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||"playwright");
const assert=require("node:assert/strict");
const base=process.env.TEST_APP_URL||"http://127.0.0.1:3107";
if(!["localhost","127.0.0.1"].includes(new URL(base).hostname))throw Error("Local only");
(async()=>{const browser=await chromium.launch({headless:true});try{
 const page=await browser.newPage({viewport:{width:360,height:850},reducedMotion:"reduce"});
 const errors=[];page.on("pageerror",e=>errors.push(e.message));
 async function ready(){await page.getByText(/Tổng cộng:/).waitFor({timeout:20000});}
 async function fit(){assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+1));}
 await page.goto(base+"/learn/hanyu/1");
 for(let i=0;i<2;i++)await page.getByRole("button",{name:"Tiếp tục",exact:true}).click();
 await page.getByRole("button",{name:"Tập viết 你好",exact:true}).click();await ready();
 await page.getByRole("button",{name:"好",exact:true}).click();await ready();
 await page.getByRole("button",{name:"Đóng luyện viết từ mới"}).click();
 await page.getByRole("button",{name:"Tiếp tục",exact:true}).click();
 await page.getByRole("button",{name:"Sang tập viết",exact:true}).click();await ready();
 const panel=page.locator("[data-lesson-writing]");
 assert.deepEqual(await panel.locator('button[aria-label^="Chọn chữ "]').allTextContents(),[..."一八五不大口白女你好马"]);
 await fit();
 await page.getByRole("button",{name:"Từng nét",exact:true}).click();await ready();
 await page.getByRole("button",{name:"Nét tiếp theo",exact:true}).click();
 await page.getByText(/Nét thứ:/).waitFor();
 await page.getByRole("button",{name:"Tập viết",exact:true}).click();
 const coords=await panel.evaluate(async el=>{
  const data=await fetch("https://cdn.jsdelivr.net/npm/hanzi-writer-data@2.0.1/%E4%B8%80.json").then(r=>r.json());
  const g=Array.from(el.querySelectorAll("svg g")).find(g=>g.getAttribute("transform")?.includes("scale")&&g.querySelector("path"));
  if(!g)throw Error("No stroke transform");
  const m=g.getScreenCTM();return data.medians[0].map(([x,y])=>{const p=new DOMPoint(x,y).matrixTransform(m);return [p.x,p.y];});
 });
 await panel.locator("svg g").first().scrollIntoViewIfNeeded();
 // Recalculate after scrolling.
 const points=await panel.evaluate(async el=>{
  const d=await fetch("https://cdn.jsdelivr.net/npm/hanzi-writer-data@2.0.1/%E4%B8%80.json").then(r=>r.json());
  const g=Array.from(el.querySelectorAll("svg g")).find(g=>g.getAttribute("transform")?.includes("scale")&&g.querySelector("path"));
  return d.medians[0].map(([x,y])=>{const p=new DOMPoint(x,y).matrixTransform(g.getScreenCTM());return [p.x,p.y]});
 });
 assert.ok(coords.length>1);
 await page.mouse.move(...points[0]);await page.mouse.down();for(const p of points.slice(1))await page.mouse.move(...p,{steps:3});await page.mouse.up();
 await page.getByText("Đã viết đúng 1/11 chữ",{exact:true}).waitFor({timeout:10000});
 await page.getByRole("button",{name:"Tiếp theo: 八",exact:true}).click();await ready();
assert.equal(await page.getByRole("button",{name:"Chọn chữ 八",exact:true}).getAttribute("aria-pressed"),"true");
 await page.goto(base+"/learn/hanyu/2");await page.getByRole("button",{name:"Từ mới",exact:true}).click();await page.getByRole("button",{name:"Tập viết 妈妈",exact:true}).click();await ready();
 await page.getByRole("button",{name:"Phát âm chữ đang viết",exact:true}).isDisabled().then(x=>assert.ok(x));
 await page.getByRole("button",{name:"Đóng luyện viết từ mới"}).click();
 await page.getByRole("button",{name:"Tập viết",exact:true}).click();await ready();
 assert.deepEqual(await page.locator('[data-lesson-writing] button[aria-label^="Chọn chữ "]').allTextContents(),[..."太汉语吗妈爸很忙他她难"]);
 for(const char of ["汉","语","妈","难"]){await page.getByRole("button",{name:"Chọn chữ "+char,exact:true}).click();await ready();}
 await fit();await page.setViewportSize({width:1280,height:850});await fit();
 assert.deepEqual(errors,[]);
 console.log("PASS shared writer, both source character sequences, vocabulary multi-character selection, stroke animation, real quiz completion, mobile/desktop, missing standalone audio disabled");
}finally{await browser.close()}})().catch(e=>{console.error(e.message);process.exitCode=1});
