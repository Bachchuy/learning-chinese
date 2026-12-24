import fs from "node:fs";
import path from "node:path";
import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {exercisePlan,exerciseFingerprint,evaluateExercise,type Approval} from "../src/core/curriculum/exercise-policy";
import type {LessonV2} from "../src/core/curriculum/lesson-v2";

type Evidence={lesson:string;blockId:string;itemId:string;page:number;sourcePage:number;key:string;fingerprint:string;checkpointSha256:string;review:string};
// Only import explicit human/visual review records kept in the private workspace.
// Never infer approval from a source-key flag or generate evidence from unreviewed content.
const [root,evidencePath]=process.argv.slice(2);
if(!root||!evidencePath)throw Error("Private checkpoint and reviewed evidence file required");
const reviewed=JSON.parse(fs.readFileSync(evidencePath,"utf8")) as Evidence[];
assert.ok(Array.isArray(reviewed)&&reviewed.length);
const manifestPath=path.join(root,"grading-approvals.json");
const manifest=JSON.parse(fs.readFileSync(manifestPath,"utf8")) as Record<string,Record<string,Approval>>;
const count=()=>Object.values(manifest).reduce((n,x)=>n+Object.keys(x).length,0);
const before=count(),seen=new Set<string>();
for(const e of reviewed){
 assert.match(e.lesson,/^hanyu\/v[1-6]\/l[1-9][0-9]?$/);
 assert.equal(e.review,"visual source + appendix");
 assert.ok(!seen.has(e.lesson+":"+e.itemId));seen.add(e.lesson+":"+e.itemId);
 const raw=fs.readFileSync(path.join(root,e.lesson.replaceAll("/","-")+".json"));
 assert.equal(createHash("sha256").update(raw).digest("hex"),e.checkpointSha256,"Checkpoint changed; re-review required");
 const d=JSON.parse(raw.toString("utf8")).draft as LessonV2;
 assert.equal(d.lessonKey,e.lesson);
 const b=d.blocks.find(x=>x.id===e.blockId);assert.ok(b);
 const i=b.items.find(x=>x.id===e.itemId);assert.ok(i);
 const plan=exercisePlan(b,i),sequence=Array.from(e.key);
 assert.equal(plan.mode,"ordering");assert.equal(i.page,e.page);assert.equal(i.answerPage,e.sourcePage);assert.equal(i.answerSource,"source-key");assert.deepEqual(i.answer,sequence);
 assert.deepEqual([...sequence].sort(),plan.choices.map(x=>x.id).sort());
 assert.equal(exerciseFingerprint(b,i),e.fingerprint,"Question changed; re-review required");
 const a:Approval={itemId:i.id,mode:"ordering",sourcePage:e.sourcePage,expected:sequence.map(x=>[x]),fingerprint:e.fingerprint};
 assert.equal(evaluateExercise(b,i,sequence,a).status,"correct");
 assert.equal(evaluateExercise(b,i,[...sequence].reverse(),a).status,"incorrect");
 (manifest[e.lesson]??={})[i.id]=a;
}
fs.writeFileSync(manifestPath,JSON.stringify(manifest,null,2)+"\n");
console.log(JSON.stringify({previous:before,current:count(),reviewed:seen.size}));
