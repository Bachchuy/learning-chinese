import test from "node:test";
import assert from "node:assert/strict";
import { speechGate, buildMandarinEvidence, type ContentState } from "../src/core/curriculum/mandarin-evidence";
import { TakePitch } from "../src/core/curriculum/take-pitch";
import type { PitchTrace, SignalQuality } from "../src/core/curriculum/pitch-analysis";
import type { Candidate } from "../src/core/curriculum/alignment-candidate";
const quality: SignalQuality = { duration: 1, rmsDb: -20, peak: .2, clippedFraction: 0, issues: [] };
const pitch: PitchTrace = { duration: 1, median: 160, voiced: 1, quality,
  points: Array.from({length:100}, (_, i) => ({ time: i/100, hz: 140+i, confidence: .95 })) };
const alignment: Candidate = { words: [{text:"你",start:0,end:.3},{text:"忙",start:.3,end:.7},{text:"吗",start:.7,end:1}], phones: [], duration: 1, elapsedMs: 10, totalMs: 20, scoringAllowed: false };
test("alignment requires explicit same-take content match and acceptable signal", () => {
  for (const state of ["unchecked", "checking", "different", "unavailable"] as ContentState[])
    assert.equal(speechGate(quality, state).allowAlignment, false);
  assert.equal(speechGate(quality, "match").allowAlignment, true);
  for (const issue of ["short", "quiet", "clipped", "invalid"] as const)
    assert.equal(speechGate({...quality, issues:[issue]}, "match").allowAlignment, false);
  assert.equal(speechGate({...quality,duration:9}, "match").allowAlignment, false);
});
test("evidence never promotes forced alignment or pitch to a pronunciation grade", () => {
  const result = buildMandarinEvidence({ target:"你忙吗", quality, content:"match", alignment, pitch });
  assert.equal(result.alignment, "candidate");
  assert.equal(result.pitch, "descriptive");
  assert.equal(result.scoringAllowed, false);
  assert.ok(result.syllables[0].f0?.medianHz);
  for (const s of result.syllables) assert.deepEqual([s.initialEvidence,s.finalEvidence,s.toneEvidence],["hold","hold","hold"]);
  const mismatch = buildMandarinEvidence({ target:"你忙吗", quality, content:"different", alignment, pitch });
  assert.equal(mismatch.alignment, "insufficient");
  assert.equal(mismatch.syllables[0].f0, null);
  assert.equal(mismatch.pitch, "descriptive");
  assert.equal(buildMandarinEvidence({target:"你忙吗",quality,content:"match",alignment:{...alignment,duration:.8},pitch}).alignment,"uncertain");
});
test("one pitch worker per take, individual abort and cached reuse", async () => {
  let calls = 0, resolve!: (p:PitchTrace)=>void;
  const resource = new TakePitch(new Float32Array(1),16000,()=>{calls++;return new Promise(r=>{resolve=r;});});
  const c = new AbortController(), a = resource.get(c.signal), b = resource.get();
  await Promise.resolve(); assert.equal(calls,1);
  c.abort(); await assert.rejects(a,{name:"AbortError"});
  resolve(pitch); assert.equal(await b,pitch); assert.equal(await resource.get(),pitch); assert.equal(calls,1);
  resource.dispose();
});
test("cancel last consumer terminates computation, retry is fresh", async () => {
  let calls=0, terminated=0;
  const resource=new TakePitch(new Float32Array(1),16000,(_s,_r,signal)=>{
    calls++;
    if(calls===2)return Promise.resolve(pitch);
    return new Promise((_resolve,reject)=>signal!.addEventListener("abort",()=>{terminated++;reject(new Error("aborted"));},{once:true}));
  });
  const c=new AbortController(), a=resource.get(c.signal);
  await Promise.resolve();c.abort();await assert.rejects(a,{name:"AbortError"});
  assert.equal(terminated,1);assert.equal(await resource.get(),pitch);assert.equal(calls,2);resource.dispose();
});
