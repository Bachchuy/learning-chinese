/* eslint-disable @typescript-eslint/no-require-imports -- local Playwright runner */
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||"playwright");
const assert=require("node:assert/strict");
const base=process.env.TEST_APP_URL||"http://127.0.0.1:3107";
if(!["localhost","127.0.0.1"].includes(new URL(base).hostname))throw Error("Local app only");
(async()=>{const browser=await chromium.launch({headless:true});try{
 const page=await browser.newPage({viewport:{width:360,height:850},reducedMotion:"reduce"});
 const errors=[];page.on("pageerror",e=>errors.push(e.message));
 let count=0;
 for(let n=3;n<=15;n++){
  assert.equal((await page.goto(base+"/learn/hanyu/"+n)).status(),200);
  await page.getByRole("heading",{name:"Hội thoại luyện tập",exact:true}).waitFor();
  await page.getByRole("button",{name:"Ẩn Pinyin",exact:true}).click();
  await page.getByRole("button",{name:"Hiện Pinyin",exact:true}).click();
  await page.getByRole("button",{name:"Học từ vựng"}).click();
  await page.getByRole("heading",{name:/Từ vựng ·/}).waitFor();
  const api=base+"/api/local-textbook-audio/hanyu/v1/l"+n;
  const manifest=await page.request.get(api);
  if(manifest.ok()){
    const clips=await manifest.json();assert.ok(Array.isArray(clips));count+=clips.length;
    for(const id of clips){const r=await page.request.get(api+"?clip="+id,{headers:{Range:"bytes=0-999"}});assert.equal(r.status(),206);assert.equal((await r.body()).length,1000);}
    assert.equal((await page.request.get(api+"?clip=../l1")).status(),404);
  }
  await page.getByRole("button",{name:"Kiểm tra",exact:true}).last().click();
  await page.getByRole("radio").nth(0).check();
  await page.getByRole("button",{name:"Kiểm tra đáp án",exact:true}).click();
  await page.getByRole("button",{name:"Câu tiếp theo",exact:true}).click();
  assert.ok(await page.getByText(/CÂU 2\//).count());
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+1));
  console.log("PASS lesson",n);
 }
 assert.deepEqual(errors,[]);
 console.log("PASS 13 practice routes; available original word clips",count);
}finally{await browser.close()}})().catch(e=>{console.error(e.message);process.exitCode=1});
