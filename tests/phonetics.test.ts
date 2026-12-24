import test from "node:test";
import assert from "node:assert/strict";
import {lessonOneAudio,lessonOneInitials,lessonOneFinals,lessonOneCombinations,lessonOneWords} from "../src/core/curriculum/lesson-one";
import {beginnerQuiz,quizForAudio} from "../src/core/curriculum/lesson-one-quiz";
import {bookOnePractice} from "../src/core/curriculum/book-one-practice";

test("every printed phonetic cell maps to one distinct bounded clip",()=>{
 const keys=[...lessonOneInitials.map(v=>"initial-"+v),...lessonOneFinals.map(v=>"final-"+v.replace("ü","v")),...lessonOneCombinations.flatMap(([,values])=>values.split(" ").map(v=>"syllable-"+v.replace("ü","v"))),...[1,2,3,4].flatMap(t=>["a","i","u"].map(v=>"tone-"+t+"-"+v))];
 assert.equal(keys.length,119);assert.equal(new Set(keys).size,119);
 assert.equal(Object.keys(lessonOneAudio).length,159);
 for(const key of keys){const span=lessonOneAudio[key as keyof typeof lessonOneAudio];assert.ok(span,key);assert.ok(span.end-span.start>.3&&span.end-span.start<1.8,key);}
});
test("all quiz choices have matching local clips and public subset is safe",()=>{
 assert.equal(beginnerQuiz.length,24);
 const known=(id:string)=>Object.hasOwn(lessonOneAudio,id)||lessonOneWords.some(w=>w.hanzi===id);
 for(const q of beginnerQuiz){assert.equal(q.choices.length,q.audio.length);assert.ok(q.answer>=0&&q.answer<q.choices.length);assert.ok(q.audio.every(known),q.id);if(q.listen)assert.ok(known(q.listen));}
 assert.ok(quizForAudio(false).every(q=>!q.localOnly));
});
test("every remaining volume-one lesson has unique practice content",()=>{
 assert.deepEqual(bookOnePractice.map(l=>l.lesson),Array.from({length:14},(_,i)=>i+2));
 for(const lesson of bookOnePractice){assert.ok(lesson.words.length>=12);assert.equal(new Set(lesson.words.map(w=>w[0])).size,lesson.words.length);assert.ok(lesson.lines.length>=2);assert.ok(lesson.words.every(w=>w.every(Boolean)));}
});
