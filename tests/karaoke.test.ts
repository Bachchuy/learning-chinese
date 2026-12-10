import test from "node:test";
import assert from "node:assert/strict";
import {activeReadingCue,lessonOneReadingCues,lessonTwoReadingCues,lessonTwoReadingTokens} from "../src/core/curriculum/karaoke";
import {lessonTwoReading} from "../src/core/curriculum/lesson-two";

test("reading cue data covers exact dialogue characters and pinyin, with silence gaps",()=>{
 assert.equal(lessonTwoReadingCues.reading.length,12);
 for(let i=0;i<4;i++){
 const tokens=lessonTwoReadingTokens[i], cues=lessonTwoReadingCues["line-"+i];
 assert.equal(tokens.hanzi.join("")+tokens.punctuation,lessonTwoReading[i][1]);
 assert.equal(tokens.pinyin.join("")+tokens.pinyinPunctuation,lessonTwoReading[i][2]);
 assert.equal(cues.length,tokens.hanzi.length);
 for(let j=0;j<cues.length;j++){
 const c=cues[j];assert.equal(c.line,i);assert.equal(c.from,j);assert.equal(c.to,j+1);assert.ok(c.end>c.start&&c.start>=0);
 assert.equal(activeReadingCue(cues,(c.start+c.end)/2),c);
 }
 }
 const cues=lessonTwoReadingCues.reading;
 assert.equal(activeReadingCue(cues,2),null);
 assert.equal(activeReadingCue(cues,-1),null);
 assert.equal(activeReadingCue(cues,10),null);
 assert.equal(activeReadingCue(cues,NaN),null);
 assert.equal(lessonOneReadingCues.reading.length,2);
 assert.equal(lessonOneReadingCues.reading[0].to,2);
});
