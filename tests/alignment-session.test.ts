import test from "node:test";
import assert from "node:assert/strict";
import {AlignmentSession} from "../src/core/curriculum/alignment-session";
class Fake{
 onmessage:((e:{data:unknown})=>void)|null=null;onerror:(()=>void)|null=null;closed=false;messages:{id:number;kind:string}[]=[];
 postMessage(m:{id:number;kind:string}){this.messages.push(m);}
 terminate(){this.closed=true;}
 reply(ok=true){const m=this.messages.at(-1)!;this.onmessage?.({data:{id:m.id,ok}});}
}
test("session reuses a worker across preparation and takes, releases on demand",async()=>{
 const ws:Fake[]=[];const s=new AlignmentSession(()=>{const w=new Fake();ws.push(w);return w as unknown as Worker;});
 const p=s.prepare();assert.equal(s.getSnapshot(),"loading");ws[0].reply();await p;assert.equal(s.getSnapshot(),"ready");
 const input=new Float32Array([.2,.1]);for(let i=0;i<2;i++){const q=s.align(input,16000,"你");assert.equal(s.getSnapshot(),"working");ws[0].reply();await q;}assert.equal(ws.length,1);assert.equal(input.length,2);
 s.dispose();assert.equal(ws[0].closed,true);assert.equal(s.getSnapshot(),"idle");
});
test("cancellation rejects in-flight work, stale response cannot settle a replacement",async()=>{
 const ws:Fake[]=[];const s=new AlignmentSession(()=>{const w=new Fake();ws.push(w);return w as unknown as Worker;});
 const p=s.prepare();const rejected=assert.rejects(p,/hủy/);s.dispose();await rejected;
 const q=s.prepare();ws[0].reply();assert.equal(s.getSnapshot(),"loading");ws[1].reply();await q;s.dispose();
});
test("idle model automatically releases; errors reset session",async()=>{
 const ws:Fake[]=[];const s=new AlignmentSession(()=>{const w=new Fake();ws.push(w);return w as unknown as Worker;},10);
 const p=s.prepare();ws[0].reply();await p;await new Promise(r=>setTimeout(r,30));assert.equal(s.getSnapshot(),"idle");assert.ok(ws[0].closed);
 const q=s.prepare();const rejected=assert.rejects(q);ws[1].reply(false);await rejected;assert.equal(s.getSnapshot(),"idle");assert.ok(ws[1].closed);
});
