import test from "node:test";
import assert from "node:assert/strict";
import {changeField,parseRecord,storageKey,summarizeProgress} from "../src/core/curriculum/progress-local";
test("local lesson progress preserves completion on repeat and scopes by account",()=>{
 let record=changeField(null,"step",2,10);record=changeField(record,"done",true,20);record=changeField(record,"done",false,30);record=changeField(record,"step",0,31);
 assert.equal(record.completedAt,20);assert.equal(record.fields.step,0);
 assert.notEqual(storageKey("account:a","hanyu/v1/l1"),storageKey("account:b","hanyu/v1/l1"));
 assert.notEqual(storageKey("account:a","hanyu/v1/l1"),storageKey("account:a","hanyu/v3/l1"));
 assert.deepEqual(parseRecord(JSON.stringify(record)),record);
 assert.throws(()=>parseRecord('{"version":2}'));
});
test("roadmap prefers active lesson and never counts a visit as completion",()=>{
 const r={a:changeField(null,"done",true,10),b:changeField(null,"step",1,20),c:changeField(null,"step",1,30)};
 assert.deepEqual(summarizeProgress(r,["a","b","c"]),{completed:["a"],active:["c","b"],next:"c"});
});
