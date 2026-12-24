import test from "node:test";
import assert from "node:assert/strict";
import {moduleList,activeAudioToken,type LessonV2,type VerifiedAudio} from "../src/core/curriculum/lesson-v2";
test("adaptive modules preserve first occurrence, group multiple readings and omit absent modules",()=>{
 const kinds=["reading","vocabulary","reading","grammar","wordUsage","exercises"] as const;
 const d:LessonV2={schemaVersion:2,lessonKey:"hanyu/v5/l1",titleHanzi:"示例",titleVi:"Minh họa",pdfStart:1,pdfEnd:1,goals:[],coverage:[],unresolved:[],blocks:kinds.map((kind,i)=>({id:String(i),kind,format:"other",title:kind,sourceHeading:kind,pages:[1],origin:"supplement",items:[]}))};
 const m=moduleList(d);
 assert.deepEqual(m.map(x=>x.kind),["reading","vocabulary","grammar","wordUsage","exercises"]);
 assert.equal(m[0].blocks.length,2);
});
test("karaoke uses explicit timing, does not highlight silence or wrong sentence",()=>{
 const a:VerifiedAudio={src:"/test",verified:true,durationMs:2000,cues:[{itemId:"i1",startMs:100,endMs:1000,tokens:[{text:"你",pinyin:"nǐ",startMs:100,endMs:300},{text:"好",pinyin:"hǎo",startMs:400,endMs:700}]}]};
 assert.equal(activeAudioToken(a,"i1",100),0);
 assert.equal(activeAudioToken(a,"i1",350),-1);
 assert.equal(activeAudioToken(a,"i1",400),1);
 assert.equal(activeAudioToken(a,"i2",400),-1);
 assert.equal(activeAudioToken(a,"i1",1000),-1);
 assert.equal(activeAudioToken(undefined,"i1",100),-1);
});
