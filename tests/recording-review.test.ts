import test from "node:test";
import assert from "node:assert/strict";
import {recordingReview} from "../src/core/curriculum/recording-review";
import type {SignalQuality} from "../src/core/curriculum/pitch-analysis";
const q:SignalQuality={duration:1,rmsDb:-20,peak:.2,clippedFraction:0,issues:[]};
test("self review signal guidance never produces grades",()=>{
 assert.equal(recordingReview(q).ready,true);
 for(const issue of ["short","quiet","clipped","invalid"] as const){
  const r=recordingReview({...q,issues:[issue]});
  assert.equal(r.ready,false);assert.equal(r.scoringAllowed,false);
 }
 for(const duration of [0,9,NaN,Infinity])assert.equal(recordingReview({...q,duration}).ready,false);
 assert.equal(recordingReview(q).scoringAllowed,false);
});
