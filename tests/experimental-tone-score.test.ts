import test from "node:test";
import assert from "node:assert/strict";
import {parseExperimentalScore} from "../src/core/curriculum/experimental-tone-score";
const valid={target:"很忙",total:2,eligible:2,experimentalToneIndex:80,syllables:[{i:0,hanzi:"很",estimatedToneCorrectness:70},{i:1,hanzi:"忙",estimatedToneCorrectness:90}],scoringAllowed:false,releaseAllowed:false};
test("experimental tone score checks exact target, coverage, values and release flags",()=>{
 assert.equal(parseExperimentalScore(valid,"很忙").experimentalToneIndex,80);
 for(const v of [{...valid,scoringAllowed:true},{...valid,releaseAllowed:true},{...valid,target:"你好"},{...valid,experimentalToneIndex:99},{...valid,syllables:[valid.syllables[0],valid.syllables[0]]},{...valid,syllables:[{...valid.syllables[0],estimatedToneCorrectness:NaN},valid.syllables[1]]},{...valid,eligible:1,syllables:[valid.syllables[0]]}])assert.throws(()=>parseExperimentalScore(v,"很忙"));
 assert.equal(parseExperimentalScore({...valid,eligible:1,syllables:[valid.syllables[0]],experimentalToneIndex:null},"很忙").experimentalToneIndex,null);
});
