import test from "node:test";
import assert from "node:assert/strict";
import { curriculumTracks, greetingPilot, hanyuVolumeOne, lessonKey, sourceInventory } from "../src/core/curriculum/catalog";

test("inventory preserves all 11 books and 76 audio files by volume", () => {
  const volumes=sourceInventory.series.flatMap(s=>s.volumes);
  assert.equal(volumes.reduce((n,v)=>n+v.pdfCount,0),11);
  assert.equal(volumes.reduce((n,v)=>n+v.audioCount,0),76);
  assert.deepEqual(sourceInventory.series[0].volumes.map(v=>v.audioCount),[15,15,10,10,13,13]);
  for(const v of volumes) assert.equal(new Set(v.sourceLessonLabels).size,v.audioCount);
});
test("lesson keys separate volumes and curricula", () => {
  assert.notEqual(lessonKey({track:"hanyu",volume:1,lesson:1}),lessonKey({track:"hanyu",volume:3,lesson:1}));
  assert.notEqual(lessonKey({track:"hsk",volume:1,lesson:1}),lessonKey({track:"hanyu",volume:1,lesson:1}));
  assert.throws(()=>lessonKey({track:"hanyu",volume:0,lesson:1}));
});
test("book 1 verified outline matches its audio filenames and page starts", () => {
  const lessons=hanyuVolumeOne.lessons;
  assert.equal(lessons.length,15);
  assert.deepEqual(lessons.map(l=>l.lesson),sourceInventory.series[0].volumes[0].sourceLessonLabels);
  assert.equal(new Set(lessons.map(l=>l.key)).size,15);
  assert.equal(lessons[0].pdfStart,19);
  assert.equal(lessons[14].pdfStart,155);
});
test("unverified source and draft cannot imply published content", () => {
  assert.equal(curriculumTracks.find(t=>t.id==="hsk")?.status,"awaiting-source");
  assert.equal(greetingPilot.publication,"draft");
  assert.ok(sourceInventory.series.every(s=>s.edition===null));
  for(const q of greetingPilot.checks) assert.ok(q.answer>=0 && q.answer<q.choices.length);
});
