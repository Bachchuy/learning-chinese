import {test} from "node:test";
import assert from "node:assert/strict";
import {contextParts} from "../src/core/curriculum/context-audio";
test("highlights the exact target without changing the sentence",()=>{
 assert.deepEqual(contextParts({sentence:"我喜欢学习汉语。",word:"汉语",offset:5}),["我喜欢学习","汉语","。"]);
});
test("rejects incorrect offsets and missing words",()=>{
 assert.equal(contextParts({sentence:"我喜欢学习汉语。",word:"汉语",offset:4}),null);
 assert.equal(contextParts({sentence:"我喜欢学习汉语。",word:"",offset:0}),null);
 assert.equal(contextParts({sentence:"我喜欢学习汉语。",word:"汉语",offset:5.5}),null);
});
