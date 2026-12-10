/* eslint-disable @typescript-eslint/no-require-imports -- optional local Playwright module */
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||"playwright");
const assert=require("node:assert/strict");
const base=process.env.TEST_APP_URL||"http://127.0.0.1:3108";
if(!["localhost","127.0.0.1"].includes(new URL(base).hostname))throw Error("Local app only");
(async()=>{const browser=await chromium.launch({headless:true});try{
for(const width of [360,768,1280]){
const page=await browser.newPage({viewport:{width,height:850},reducedMotion:"reduce"});
const errors=[];page.on("pageerror",e=>errors.push(e.message));
async function layout(label){const d=await page.evaluate(()=>({w:document.documentElement.clientWidth,s:document.documentElement.scrollWidth}));assert.ok(d.s<=d.w+1,label+" overflow "+width);console.log("PASS",width,label);}
assert.equal((await page.goto(base+"/learn")).status(),200);
await page.getByRole("heading",{name:"Giáo trình",exact:true}).waitFor();await layout("library");
await page.getByRole("link",{name:"Xem lộ trình"}).click();await page.waitForURL("**/learn/hanyu");
await page.getByRole("heading",{name:"Mục lục quyển 1"}).waitFor();assert.equal(await page.locator("main ol > li").count(),15);await layout("outline");
await page.getByRole("link",{name:"Học thử bài 1",exact:true}).first().click();await page.waitForURL("**/learn/hanyu/1");
await page.getByRole("heading",{name:"Bạn sẽ học được gì?"}).waitFor();await layout("intro");
await page.getByRole("button",{name:"Nghe phát âm"}).click();
await page.getByRole("button",{name:"Tiếp tục"}).click();await page.getByRole("heading",{name:"Bài khóa · Xin chào"}).waitFor();await layout("reading");
await page.getByRole("button",{name:"Ẩn Pinyin"}).click();await page.getByRole("button",{name:"Hiện Pinyin"}).click();
await page.getByRole("button",{name:"Ẩn nghĩa"}).click();await page.getByRole("button",{name:"Hiện nghĩa"}).click();
await page.getByRole("button",{name:"Tiếp tục"}).click();await page.getByRole("heading",{name:"Bốn thanh điệu"}).waitFor();await layout("tones");
await page.getByRole("button",{name:"Tiếp tục"}).click();await page.getByRole("heading",{name:"Từ vựng minh họa"}).waitFor();await layout("vocabulary");
await page.getByRole("button",{name:"Bắt đầu kiểm tra"}).click();
assert.equal(await page.getByRole("button",{name:"Kiểm tra đáp án"}).isDisabled(),true);
await page.getByRole("radio").nth(0).check();await page.getByRole("button",{name:"Kiểm tra đáp án"}).click();
await page.getByText("Chưa đúng. Hãy xem lại quy tắc.").waitFor();await layout("wrong answer");
await page.getByRole("button",{name:"Câu tiếp theo"}).click();
await page.getByRole("radio").nth(1).check();await page.getByRole("button",{name:"Kiểm tra đáp án"}).click();await page.getByText("Chính xác!",{exact:true}).waitFor();
await page.getByRole("button",{name:"Câu tiếp theo"}).click();
await page.getByRole("radio").nth(0).check();await page.getByRole("button",{name:"Kiểm tra đáp án"}).click();await page.getByRole("button",{name:"Xem kết quả"}).click();
await page.getByRole("heading",{name:"Hoàn thành học thử"}).waitFor();await page.getByText("2/3",{exact:true}).waitFor();await layout("result");
await page.getByRole("button",{name:"Học lại"}).click();await page.getByRole("heading",{name:"Bạn sẽ học được gì?"}).waitFor();assert.equal(await page.getByRole("progressbar").getAttribute("aria-valuenow"),"0");
assert.deepEqual(errors,[]);console.log("PASS",width,"complete flow and reset");await page.close();
}
}finally{await browser.close()}})().catch(e=>{console.error(e.message);process.exitCode=1});
