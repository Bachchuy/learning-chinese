/* eslint-disable @typescript-eslint/no-require-imports */
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||"playwright");
const base=process.env.TEST_APP_URL||"http://127.0.0.1:3107";
(async()=>{
 for(const channel of ["msedge","chrome"]){
  let browser;try{browser=await chromium.launch({channel});const page=await browser.newPage();await page.goto(base+"/learn/studio/pronunciation/developer");await page.getByText("Công cụ nâng cao",{exact:true}).click();
   await page.getByRole("button",{name:"Đối chiếu nội dung",exact:true}).click();
   await page.getByRole("button",{name:"Kiểm tra hỗ trợ local"}).click({timeout:10000});
   await page.waitForFunction(()=>!document.body.innerText.includes("Đang kiểm tra…"),{},{timeout:10000});
   console.log(channel+": "+await page.locator("section").filter({has:page.getByRole("heading",{name:"Đối chiếu nội dung độc lập"})}).innerText());
  }catch(e){console.log(channel+": BLOCKED — "+e.message.split("\n")[0]);process.exitCode=1;}finally{await browser?.close().catch(()=>{});}
 }
})().catch(e=>{console.error(e);process.exitCode=1});
