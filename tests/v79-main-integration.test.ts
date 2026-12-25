import test from "node:test";
import assert from "node:assert/strict";
import type {LessonV2} from "../src/core/curriculum/lesson-v2";
import {mergeApprovedV79Corrections} from "../src/core/curriculum/v79-rejection-corrections";

const lesson={schemaVersion:2,lessonKey:"hanyu/v2/l29",titleHanzi:"测试",titleVi:"test",pdfStart:1,pdfEnd:2,goals:[],coverage:[],unresolved:[],blocks:[{id:"b1",kind:"reading",format:"dialogue",title:"",sourceHeading:"",pages:[1],origin:"source",items:[{id:"a",page:1,hanzi:"干",pinyin:"gàn"},{id:"b",page:1,hanzi:"什么？",pinyin:"shénme?"}]},{id:"v",kind:"vocabulary",format:"vocabulary",title:"",sourceHeading:"",pages:[2],origin:"source",items:[]}]} as LessonV2;
const digest="a".repeat(64),manifestDigest="b".repeat(64);
const sidecar={schemaVersion:1,lessonKey:"hanyu/v2/l29",sourceSha256:digest,firstVocabularyMs:10000,cues:[{itemId:"a",startMs:1000,endMs:2000,tokens:[]},{itemId:"b",startMs:2000,endMs:3000,tokens:[]} ]};
const correction={kind:"v79-eight-rejection-corrections",status:"USER_REJECTED_CUES_CORRECTED_FOR_FOCUSED_REVIEW_ONLY",sourceAudioModified:false,v77Modified:false,v78Modified:false,humanApproved:false,timingGold:false,count:8,items:[{tag:"v2-l29",itemId:"a",correctedHanzi:"干什么？",correctedPinyin:"gàn shénme?",correctedWindowMs:[1000,3000],clipPath:"v79-corrected-cues/a.wav",clipSha256:"c".repeat(64),clipBytes:100,durationMs:2000,previousUserDecision:"REJECT",status:"PROVISIONAL_CORRECTION_NOT_APPROVED",karaokeTokens:[{text:"干",pinyin:"gàn",startMs:1100,endMs:1600},{text:"什",pinyin:"shén",startMs:1650,endMs:2100},{text:"么",pinyin:"me",startMs:2150,endMs:2500}],mergedContinuationIds:["b"],mfaDualValid:true}]};
const approval={kind:"v79-human-integration-approval",version:1,correctionManifestSha256:manifestDigest,items:[{tag:"v2-l29",itemId:"a",decision:"APPROVE",decidedAt:"2026-12-23T17:00:13Z",approvalScope:"approved corrected text and boundary for local integration; token timing remains provisional"}]};

test("main-site V79 merge updates text, timing, and folds the duplicate continuation",()=>{
 const result=mergeApprovedV79Corrections(lesson,sidecar,correction,approval,digest,manifestDigest);
 assert.ok(result);
 assert.equal(result.lesson.blocks[0].items.length,1);
 assert.equal(result.lesson.blocks[0].items[0].hanzi,"干什么？");
 assert.deepEqual(result.sidecar.cues.map(c=>c.itemId),["a"]);
 assert.equal(result.sidecar.cues[0].tokens.length,3);
});

test("main-site V79 merge keeps MFA-fallback timing unhighlighted",()=>{
 const fallback={...correction,items:[{...correction.items[0],mfaDualValid:false}]};
 const result=mergeApprovedV79Corrections(lesson,sidecar,fallback,approval,digest,manifestDigest);
 assert.ok(result);
 assert.equal(result.sidecar.cues[0].tokens.length,0);
});

test("main-site V79 merge fails closed for a stale approval digest",()=>{
 assert.equal(mergeApprovedV79Corrections(lesson,sidecar,correction,approval,digest,"f".repeat(64)),undefined);
});
