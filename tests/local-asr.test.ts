import test from "node:test";
import assert from "node:assert/strict";
import {comparePilotTranscript} from "../src/core/curriculum/local-asr";
test("same-take content comparator normalizes restricted traditional forms only",()=>{
 assert.equal(comparePilotTranscript("漢語難嗎？","汉语难吗"),"match");
 assert.equal(comparePilotTranscript("你盲吗","你忙吗"),"different");
 assert.equal(comparePilotTranscript("你忙吗 1","你忙吗"),"different");
 assert.equal(comparePilotTranscript("不太难","你忙吗"),"different");
 assert.equal(comparePilotTranscript("！？","你忙吗"),"unavailable");
});
