import test from "node:test";
import assert from "node:assert/strict";
import {compareTranscript,estimatePitch,relativePitch,nextTurn,dialogue} from "../src/core/curriculum/speaking-studio";
test("transcript comparison checks exact normalized content, never pronunciation",()=>{assert.equal(compareTranscript("你忙吗","你忙吗？"),"match");assert.equal(compareTranscript("他","她"),"different");assert.equal(compareTranscript("","她"),"unavailable");assert.equal(nextTurn(3),4);assert.equal(nextTurn(4),4);assert.equal(dialogue.filter(x=>x.role==="B").length,2);});
test("F0 detects synthetic voiced tones and rejects silence",()=>{const rate=16000;for(const hz of [100,180,260,400]){const s=Float32Array.from({length:rate},(_,i)=>.15*Math.sin(2*Math.PI*hz*i/rate));const p=estimatePitch(s,rate);assert.ok(p.median!==null);assert.ok(Math.abs(p.median-hz)/hz<.04,String(p.median));assert.ok(p.voiced>.8);assert.ok(relativePitch(p).some(x=>x.value!==null&&Math.abs(x.value)<.5));}const silent=estimatePitch(new Float32Array(rate),rate);assert.equal(silent.median,null);assert.equal(silent.voiced,0);});
test("pitch estimation bounds runtime and preserves silence gaps",()=>{const rate=16000,s=Float32Array.from({length:rate*10},(_,i)=>i<rate/2?0:.1*Math.sin(2*Math.PI*200*i/rate));const p=estimatePitch(s,rate);assert.equal(p.duration,8);assert.ok(p.points.slice(0,8).every(x=>x.hz===null));});

test("F0 tracker handles harmonic-rich signals and glides, refuses clipping and quiet audio",()=>{
 const rate=48000;
 const s=Float32Array.from({length:rate},(_,i)=>{const t=i/rate,p=2*Math.PI*137.3*t;return .06*Math.sin(p)+.16*Math.sin(2*p)+.08*Math.sin(3*p);});
 const trace=estimatePitch(s,rate);assert.ok(trace.median&&Math.abs(trace.median-137.3)<2,String(trace.median));
 const glide=Float32Array.from({length:rate},(_,i)=>{const t=i/rate;return .15*Math.sin(2*Math.PI*(110*t+90*t*t));});
 const g=estimatePitch(glide,rate);const voiced=g.points.filter(p=>p.hz!==null);assert.ok(voiced.length>70);assert.ok(voiced.every(p=>Math.abs(p.hz!-(110+180*p.time))<12));
 const clip=estimatePitch(Float32Array.from({length:rate},(_,i)=>i%10<5?1:-1),rate);assert.ok(clip.quality.issues.includes("clipped"));
 const quiet=estimatePitch(Float32Array.from({length:rate},(_,i)=>.0001*Math.sin(2*Math.PI*200*i/rate)),rate);assert.ok(quiet.quality.issues.includes("quiet"));
});
test("F0 tracker rejects deterministic broadband noise",()=>{let seed=123;const s=Float32Array.from({length:16000},()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return .15*(seed/4294967296*2-1);});const p=estimatePitch(s,16000);assert.ok(p.voiced<.05,String(p.voiced));});

test("pitch timestamps remain monotonic across changes in voicing",()=>{const rate=16000,s=Float32Array.from({length:rate},(_,i)=>i<5000||i>11000?0:.2*Math.sin(2*Math.PI*600*i/rate));const p=estimatePitch(s,rate);assert.ok(p.points.every((x,i)=>i===0||x.time>p.points[i-1].time));});

test("pitch path prefers stable periodic candidates over isolated octave errors and preserves explicit silence",async()=>{
 const {trackCandidates}=await import("../src/core/curriculum/pitch-analysis");
 const c=(hz:number|null,cost:number)=>({hz,cost,confidence:hz===null?0:.9});
 const frames=[[c(null,0),c(150,-.3)],[c(null,0),c(150,-.2),c(300,-.25)],[c(null,0),c(152,-.3)],[c(null,0)],[c(null,0),c(240,-.3)]];
 assert.deepEqual(trackCandidates(frames).map(p=>p.hz),[150,150,152,null,240]);
});
test("pitch tracker handles amplitude modulation without filling long silent gaps",()=>{
 const rate=16000;
 const s=Float32Array.from({length:rate*2},(_,i)=>{const t=i/rate;if(t>.8&&t<1.2)return 0;return (.09+.06*Math.sin(2*Math.PI*4*t))*Math.sin(2*Math.PI*173.5*t);});
 const p=estimatePitch(s,rate);assert.ok(p.median&&Math.abs(p.median-173.5)<2);assert.ok(p.points.filter(x=>x.time>.95&&x.time<1.05).every(x=>x.hz===null));
});
