import test from "node:test";
import assert from "node:assert/strict";
import {mergeLessonRecord,type LocalLessonRecord} from "../src/core/curriculum/progress-local";

const record=(fields:Record<string,unknown>,updatedAt:number,completedAt?:number):LocalLessonRecord=>({version:1,fields,updatedAt,...(completedAt!==undefined?{completedAt}:{})});

test("mergeLessonRecord returns the existing record when only one side exists",()=>{
 const local=record({local:true},10);
 assert.equal(mergeLessonRecord(local,null),local);
 assert.equal(mergeLessonRecord(null,local),local);
 assert.equal(mergeLessonRecord(null,null),null);
});

test("mergeLessonRecord preserves non-overlapping fields from both records",()=>{
 assert.deepEqual(mergeLessonRecord(record({local:1,shared:"old"},10),record({remote:2,shared:"new"},20)),record({local:1,shared:"new",remote:2},20));
 assert.deepEqual(mergeLessonRecord(record({local:1,shared:"old"},20),record({remote:2,shared:"new"},10)),record({remote:2,shared:"old",local:1},20));
});

test("mergeLessonRecord preserves completion and keeps its earliest timestamp",()=>{
 assert.deepEqual(mergeLessonRecord(record({done:true},20,20),record({step:2},30)),record({done:true,step:2},30,20));
 assert.deepEqual(mergeLessonRecord(record({done:true},20,20),record({step:2},30,15)),record({done:true,step:2},30,15));
});

test("mergeLessonRecord lets the record with the newest timestamp win conflicting fields",()=>{
 assert.deepEqual(mergeLessonRecord(record({step:1},100),record({step:2},200)),record({step:2},200));
 assert.deepEqual(mergeLessonRecord(record({step:1},200),record({step:2},100)),record({step:1},200));
});
