import test from "node:test";
import assert from "node:assert/strict";
import {matchesPinyin,matchesSentence,recommend,evidence,type Attempt} from "../src/core/curriculum/active-learning";
test("Pinyin requires tone and accepts numeric or diacritic encoding",()=>{assert.ok(matchesPinyin("mang2","máng"));assert.ok(matchesPinyin("máng","máng"));assert.ok(!matchesPinyin("mang","máng"));assert.ok(!matchesPinyin("mang3","máng"));assert.ok(matchesPinyin("lv4","lǜ"));assert.ok(matchesPinyin("ma5","ma"));assert.ok(!matchesPinyin("máng2","máng"));});
test("recommend retries first and separate self review from independent",()=>{const a:Attempt[]=[{id:"a",task:"reading",outcome:"self-review",at:1},{id:"b",task:"pinyin",outcome:"retry",at:2}];assert.equal(recommend(a).id,"pinyin");assert.equal(evidence(a)[0].independent,false);assert.ok(matchesSentence("汉语不太难。","汉语不太难"));});
