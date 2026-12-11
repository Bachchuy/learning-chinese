import fs from "node:fs";
import path from "node:path";
import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {exercisePlan,exerciseFingerprint,evaluateExercise,type Approval} from "../src/core/curriculum/exercise-policy";
import type {LessonV2} from "../src/core/curriculum/lesson-v2";
type Evidence={lesson:string;blockId:string;itemId:string;page:number;sourcePage:number;key:string[];fingerprint:string;checkpointSha256:string;review:string};
const [root,evidencePath]=process.argv.slice(2);
if(!root||!evidencePath)throw Error("Private checkpoint and explicit visual review evidence required");
const reviewed=JSON.parse(fs.readFileSync(evidencePath,"utf8")) as Evidence[];
assert.ok(Array.isArray(reviewed)&&reviewed.length);
const manifestPath=path.join(root,"grading-approvals.json");
const manifest=JSON.parse(fs.readFileSync(manifestPath,"utf8")) as Record<string,Record<string,Approval>>;
const count=()=>Object.values(manifest).reduce((n,x)=>n+Object.keys(x).length,0);
const before=count(),seen=new Set<string>();let slots=0,alternativeChecks=0;
for(const e of reviewed){
 assert.match(e.lesson,/^hanyu\/v[1-6]\/l[1-9][0-9]?$/);
 assert.equal(e.review,"visual source + appendix");
 assert.ok(!seen.has(e.lesson+":"+e.itemId));seen.add(e.lesson+":"+e.itemId);
 const raw=fs.readFileSync(path.join(root,e.lesson.replaceAll("/","-")+".json"));
 assert.equal(createHash("sha256").update(raw).digest("hex"),e.checkpointSha256,"Checkpoint changed");
 const d=JSON.parse(raw.toString("utf8")).draft as LessonV2;assert.equal(d.lessonKey,e.lesson);
 const b=d.blocks.find(x=>x.id===e.blockId);assert.ok(b);const i=b.items.find(x=>x.id===e.itemId);assert.ok(i);
 const plan=exercisePlan(b,i);assert.equal(plan.mode,"slots");
 assert.equal(i.page,e.page);assert.equal(i.answerPage,e.sourcePage);assert.equal(i.answerSource,"source-key");assert.deepEqual(i.answer,e.key);
 assert.equal(plan.slots,e.key.length);assert.equal(exerciseFingerprint(b,i),e.fingerprint);
 const expected=e.key.map(x=>x.split(/[\/／]/).map(v=>v.trim()));assert.ok(expected.every(a=>a.length&&a.every(Boolean)));
 const a:Approval={itemId:i.id,mode:"slots",sourcePage:e.sourcePage,expected,fingerprint:e.fingerprint};
 const primary=expected.map(x=>x[0]);
 assert.equal(evaluateExercise(b,i,primary,a).status,"correct");
 for(let n=0;n<expected.length;n++)for(const v of expected[n].slice(1)){
  const response=[...primary];response[n]=v;assert.equal(evaluateExercise(b,i,response,a).status,"correct");alternativeChecks++;
 }
 const wrong=[...primary];wrong[0]="__TEST_INVALID__";assert.equal(evaluateExercise(b,i,wrong,a).status,"incorrect");
 assert.equal(evaluateExercise(b,i,primary.slice(1),a).status,"incomplete");
 (manifest[e.lesson]??={})[i.id]=a;slots+=plan.slots;
}
fs.writeFileSync(manifestPath,JSON.stringify(manifest,null,2)+"\n");
console.log(JSON.stringify({previous:before,current:count(),reviewed:seen.size,slots,alternativeChecks}));
