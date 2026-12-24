import test from "node:test";
import assert from "node:assert/strict";
import {prepareAlignmentInput,restoreAlignment} from "../src/core/curriculum/alignment-input";
test("trim only long quiet edges, keep margins and internal pauses",()=>{
 const x=new Float32Array(32000);x.fill(.1,8000,11200);x.fill(.1,16000,22400);
 const t=prepareAlignmentInput(x);assert.equal(t.offset,.38);assert.equal(t.pcm.length,18240);
 assert.ok(t.pcm.slice(5120,8000).every(v=>v===0));
 assert.equal(prepareAlignmentInput(new Float32Array(16000)).offset,0);
});
test("map alignment intervals back to original capture clock",()=>{
 const c={words:[{text:"你",start:.1,end:.3}],phones:[{text:"i",start:.2,end:.3}],duration:.5,elapsedMs:1,totalMs:2,scoringAllowed:false as const};
 const result=restoreAlignment(c,.5,1.2);assert.equal(result.words[0].start,.6);assert.equal(result.duration,1.2);assert.equal(result.scoringAllowed,false);
 assert.throws(()=>restoreAlignment(c,.9,1.2));
});
