import test from "node:test";
import assert from "node:assert/strict";
import {phoneticTarget,summarizeSyllable} from "../src/core/curriculum/phonetic-analysis";
import {dialogue} from "../src/core/curriculum/speaking-studio";
import type {PitchTrace} from "../src/core/curriculum/pitch-analysis";
test("reviewed targets cover all four dialogue lines in exact order",()=>{for(const l of dialogue){const p=phoneticTarget(l.hanzi);assert.ok(p);assert.equal(p.map(x=>x.hanzi).join(""),l.hanzi.replace(/[^\p{Script=Han}]/gu,""));}assert.equal(phoneticTarget("陌生句子"),null);assert.equal(phoneticTarget("constructor"),null);});
test("curated tone sandhi preserves lexical forms and zero initials",()=>{const b=phoneticTarget("不太难")!;assert.equal(b[0].lexical,4);assert.equal(b[0].surface,2);assert.equal(phoneticTarget("你好")![0].surface,2);const y=phoneticTarget("汉语难吗")!;assert.equal(y[1].initial,"");assert.equal(y[1].final,"ü");assert.equal(y[3].surface,5);});
function trace():PitchTrace{return {duration:1,median:150,voiced:1,quality:{duration:1,rmsDb:-20,peak:.2,clippedFraction:0,issues:[]},points:Array.from({length:100},(_,i)=>({time:i*.01,hz:100+i,confidence:.95}))};}
test("measurements use only selected interval and reliable periodicity, not a tone label",()=>{const p=summarizeSyllable(trace(),{text:"你",start:.2,end:.5});assert.equal(p.frames,30);assert.equal(p.status,"descriptive");assert.ok(p.medianHz!>=120&&p.medianHz!<150);assert.ok(p.deltaSt!>0);});
test("abstains on weak or clipped input and does not extrapolate missing endpoints",()=>{const t=trace();t.points.forEach(p=>p.confidence=.7);assert.equal(summarizeSyllable(t,{text:"你",start:.2,end:.5}).medianHz,null);const x=trace();x.points.filter(p=>p.time<.2).forEach(p=>p.hz=null);const p=summarizeSyllable(x,{text:"你",start:0,end:.5});assert.equal(p.firstHz,null);assert.equal(p.deltaSt,null);x.quality.issues.push("clipped");assert.equal(summarizeSyllable(x,{text:"你",start:0,end:1}).status,"insufficient");});
