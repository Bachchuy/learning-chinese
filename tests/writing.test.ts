import test from "node:test";
import assert from "node:assert/strict";
import {lessonOneWritingChars,lessonOneWords} from "../src/core/curriculum/lesson-one";
import {writingChars,lessonTwoWords} from "../src/core/curriculum/lesson-two";

test("lesson writing lists preserve source order and are covered by vocabulary",()=>{
 assert.deepEqual([...lessonOneWritingChars],[..."一八五不大口白女你好马"]);
 assert.deepEqual([...writingChars],[..."太汉语吗妈爸很忙他她难"]);
 assert.equal(new Set(lessonOneWritingChars).size,11);
 assert.equal(new Set(writingChars).size,11);
 for(const c of lessonOneWritingChars)assert.ok(lessonOneWords.some(w=>w.hanzi.includes(c)),c);
 for(const c of writingChars)assert.ok(lessonTwoWords.some(w=>w[0].includes(c)),c);
});
