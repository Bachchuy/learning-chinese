import test from "node:test";
import assert from "node:assert/strict";
import {lessonTwoReading,lessonTwoWords,nasalFinals,nasalRows,lessonTwoNotes,exerciseGroups,writingChars} from "../src/core/curriculum/lesson-two";
test("lesson two covers all source sections and nasal matrix",()=>{
 assert.equal(lessonTwoReading.length,4);assert.equal(lessonTwoWords.length,14);
 assert.equal(new Set(lessonTwoWords.map(w=>w[0])).size,14);
 assert.equal(nasalFinals.length,5);const cells=nasalRows.flatMap(([initial,values])=>values.split(" ").map(v=>({initial,v})));
 assert.equal(cells.length,49);assert.equal(new Set(cells.map(x=>x.v)).size,49);
 for(const {initial,v} of cells)assert.ok(nasalFinals.some(f=>initial+f===v),v);
 assert.equal(lessonTwoNotes.length,3);assert.equal(exerciseGroups.length,8);assert.equal(writingChars.length,11);
});
