import test from "node:test";
import assert from "node:assert/strict";
import {lessonSections,existingLessonCoverage,isValidAudioBinding} from "../src/core/curriculum/lesson-contract";
import {hanyuVolumeOne} from "../src/core/curriculum/catalog";
test("lesson contract keeps source ranges and review gates explicit",()=>{
 assert.equal(new Set(lessonSections.map(s=>s.id)).size,7);
 for(const l of existingLessonCoverage){
  const ref=hanyuVolumeOne.lessons.find(r=>r.key===l.key)!;
  assert.equal(l.pdfStart,ref.pdfStart);
  assert.equal(l.pdfEnd,hanyuVolumeOne.lessons[ref.lesson].pdfStart-1);
  assert.notEqual(l.stage,"accepted");
 }
 const clip={id:"word-0",sourceSha256:"a".repeat(64),start:1,end:2,transcript:"你好",review:"candidate" as const};
 assert.ok(isValidAudioBinding(clip,3));assert.ok(!isValidAudioBinding({...clip,end:4},3));assert.ok(!isValidAudioBinding({...clip,id:"../file"},3));
});
