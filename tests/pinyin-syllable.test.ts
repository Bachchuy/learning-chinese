import test from "node:test";
import assert from "node:assert/strict";
import {parsePinyinSyllable,commonSyllableCount} from "../src/core/curriculum/pinyin-syllable";
import {phoneticTarget} from "../src/core/curriculum/phonetic-analysis";
test("standard syllables decompose orthography and numeric/diacritic tones",()=>{
 assert.ok(commonSyllableCount>380);
 for(const [s,i,f,t] of [["nǐ","n","i",3],["SHUI3","sh","uei",3],["liú","l","iou",2],["lǜ","l","ü",4],["lv4","l","ü",4],["lu:4","l","ü",4],["xué","x","üe",2],["jūn","j","ün",1],["yǔ","","ü",3],["yuán","","üan",2],["wěi","","uei",3],["ma5","m","a",5],["ma0","m","a",5],["ma","m","a",null]] as const){
 const r=parsePinyinSyllable(s);assert.ok(r,s);assert.deepEqual([r.initial,r.final,r.tone],[i,f,t],s);
 }
 assert.equal(parsePinyinSyllable("shì")?.apicalI,true);assert.equal(parsePinyinSyllable("nǐ")?.apicalI,false);
});
test("rejects invalid spellings, ambiguous words and duplicate or misplaced marks",()=>{
 for(const s of ["","ni hao","hànyǔ","shü","biong","qong","nǐ3","shuǐ4","shǔi","nǐǐ","ni6","nǐ!","constructor","ü","ü4","huar","a".repeat(33)])assert.equal(parsePinyinSyllable(s),null,s);
});
test("all curated targets remain consistent with spelling parser (not acoustic labels)",()=>{
 for(const phrase of ["你忙吗","很忙","汉语难吗","不太难","你好","不是","一个"]){
 for(const s of phoneticTarget(phrase)!){const r=parsePinyinSyllable(s.pinyin);assert.ok(r);assert.equal(r.initial,s.initial);assert.equal(r.final,s.final);assert.equal(r.tone??5,s.lexical);}
 }
});
