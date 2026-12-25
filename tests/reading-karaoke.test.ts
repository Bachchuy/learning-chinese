import test from "node:test";
import assert from "node:assert/strict";
import type {LessonV2} from "../src/core/curriculum/lesson-v2";
import {verifiedReadingAudio,readingSequence,readingPassageBounds,activeReadingItem,formatReadingTime} from "../src/core/curriculum/reading-karaoke";

const lesson={schemaVersion:2,lessonKey:"hanyu/v1/l3",blocks:[{id:"b01",kind:"reading",items:[{id:"a",hanzi:"你好！",pinyin:"Nǐ hǎo!"},{id:"b",hanzi:"好。",pinyin:"Hǎo."},{id:"c",hanzi:"你呢？",pinyin:"Nǐ ne?"},{id:"d",hanzi:"谢谢。",pinyin:"Xièxie."}]},{id:"b02",kind:"vocabulary",items:[{id:"word",hanzi:"你好",pinyin:"Nǐ hǎo"}]}]} as unknown as LessonV2;
const cue=(id:string,a:number,b:number,tokens:unknown[]=[])=>({itemId:id,startMs:a,endMs:b,tokens});
const sample={schemaVersion:1,lessonKey:"hanyu/v1/l3",sourceSha256:"digest",firstVocabularyMs:9000,cues:[
 cue("a",1000,2100,[{text:"你",pinyin:"Nǐ",startMs:1050,endMs:1500},{text:"好",pinyin:"hǎo",startMs:1550,endMs:2050}]),
 cue("b",2300,3000,[{text:"好",pinyin:"Hǎo",startMs:2300,endMs:3000}]),
 cue("c",2900,3900,[{text:"你",pinyin:"Nǐ",startMs:3000,endMs:3400},{text:"呢",pinyin:"ne",startMs:3450,endMs:3800}]),
 cue("d",9500,10500,[])
]};
test("verified sidecar requires exact lesson and source digest",()=>{
 assert.equal(verifiedReadingAudio(lesson,"track","wrong",sample),undefined);
 assert.equal(verifiedReadingAudio(lesson,"track","digest",{...sample,lessonKey:"hanyu/v1/l4"}),undefined);
 assert.equal(verifiedReadingAudio(lesson,"track","digest",{...sample,firstVocabularyMs:-1}),undefined);
});
test("verified audio retains punctuation untouched and does not invent tokens",()=>{
 const audio=verifiedReadingAudio(lesson,"track","digest",sample);
 assert.ok(audio);
 assert.equal(audio.cues[0].tokens.map(t=>t.text).join(""),"你好");
 assert.equal(audio.cues[0].tokens.map(t=>t.pinyin).join(" "),"Nǐ hǎo");
 assert.deepEqual(audio.cues.map(c=>c.itemId),["a","b","c","d"]);
 const changed={...sample,cues:[cue("a",1000,2100,[{text:"他",pinyin:"Nǐ",startMs:1050,endMs:1500},{text:"好",pinyin:"hǎo",startMs:1550,endMs:2050}]),cue("word",2200,2400,[])]};
 const safe=verifiedReadingAudio(lesson,"track","digest",changed);
 assert.ok(safe);
 assert.equal(safe.cues[0].tokens.length,0);
 assert.equal(safe.cues.length,1);
});
test("grouped Pinyin may map to per-character karaoke tokens without changing source text",()=>{
 const grouped={schemaVersion:2,lessonKey:"hanyu/v1/l3",blocks:[{id:"r",kind:"reading",items:[{id:"g",hanzi:"他们。",pinyin:"Tāmen."}]}]} as unknown as LessonV2;
 const raw={schemaVersion:1,lessonKey:"hanyu/v1/l3",sourceSha256:"digest",cues:[cue("g",100,1000,[{text:"他",pinyin:"Tā",startMs:150,endMs:400},{text:"们",pinyin:"men",startMs:450,endMs:800}])]};
 const audio=verifiedReadingAudio(grouped,"track","digest",raw);
 assert.ok(audio);
 assert.equal(audio.cues[0].tokens.length,2);
 assert.equal(audio.cues[0].tokens.map(t=>t.pinyin).join(""),"Tāmen");
});

test("reading sequence excludes post-vocabulary text and overlapping cues",()=>{
 const audio=verifiedReadingAudio(lesson,"track","digest",sample);
 assert.ok(audio);
 assert.deepEqual(readingSequence(audio).map(x=>x.itemId),["a","b"]);
 assert.deepEqual(readingSequence(undefined),[]);
});

test("reading passage bounds use firstVocabularyMs or fall back to durationMs",()=>{
 const audio=verifiedReadingAudio(lesson,"track","digest",sample);
 assert.ok(audio);
 assert.deepEqual(readingPassageBounds(audio),{startMs:0,endMs:9000});
 const noVocab=verifiedReadingAudio(lesson,"track","digest",{...sample,firstVocabularyMs:null});
 assert.ok(noVocab);
 assert.deepEqual(readingPassageBounds(noVocab),{startMs:0,endMs:10500});
 assert.equal(readingPassageBounds(undefined),undefined);
});

test("active reading item highlights only within cue bounds and stays null in gaps",()=>{
 const audio=verifiedReadingAudio(lesson,"track","digest",sample);
 assert.ok(audio);
 assert.equal(activeReadingItem(audio,0),null);
 assert.equal(activeReadingItem(audio,500),null);
 assert.equal(activeReadingItem(audio,1000),"a");
 assert.equal(activeReadingItem(audio,2099),"a");
 assert.equal(activeReadingItem(audio,2100),null);
 assert.equal(activeReadingItem(audio,2200),null);
 assert.equal(activeReadingItem(audio,2300),"b");
 assert.equal(activeReadingItem(audio,2999),"b");
 assert.equal(activeReadingItem(audio,3000),null);
 assert.equal(activeReadingItem(audio,9600),null);
 assert.equal(activeReadingItem(undefined,1500),null);
});

test("format reading time clamps negative and formats minutes seconds",()=>{
 assert.equal(formatReadingTime(0),"0:00");
 assert.equal(formatReadingTime(59000),"0:59");
 assert.equal(formatReadingTime(65000),"1:05");
 assert.equal(formatReadingTime(-100),"0:00");
});
