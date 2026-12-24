import test from "node:test";
import assert from "node:assert/strict";
import {articulationFor,articulationGroups} from "../src/core/curriculum/articulation";
import {parsePinyinSyllable} from "../src/core/curriculum/pinyin-syllable";
test("articulation groups map parsed orthography without acoustic claims",()=>{
 for(const [input,expected] of [["zā",["dental"]],["chā",["retroflex"]],["xué",["palatal","rounded"]],["lǜ",["rounded"]],["yǔ",["rounded"]],["nǐ",[]]] as const){const p=parsePinyinSyllable(input)!;assert.deepEqual(articulationFor(p.initial,p.final),expected);}
 assert.equal(new Set(articulationGroups.map(g=>g.id)).size,4);
 for(const g of articulationGroups)for(const e of g.examples)assert.ok(parsePinyinSyllable(e),e);
});
