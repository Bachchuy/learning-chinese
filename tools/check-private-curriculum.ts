import fs from "node:fs";
import path from "node:path";
import assert from "node:assert/strict";
import {exercisePlan,evaluateExercise,exerciseFingerprint,type Approval} from "../src/core/curriculum/exercise-policy";
import type {LessonV2} from "../src/core/curriculum/lesson-v2";
const root=process.argv[2];if(!root)throw Error("Provide local private checkpoint directory.");
const manifest=JSON.parse(fs.readFileSync(path.join(root,"grading-approvals.json"),"utf8")) as Record<string,Record<string,Approval>>;
const files=fs.readdirSync(root).filter(n=>/^hanyu-v\d+-l\d+\.json$/.test(n));
const count:Record<string,number>={};const bump=(k:string)=>count[k]=(count[k]??0)+1;
const used=new Set<string>();for(const name of files){
 const d=JSON.parse(fs.readFileSync(path.join(root,name),"utf8")).draft as LessonV2;
 assert.equal(name,d.lessonKey.replaceAll("/","-")+".json");bump("lessons");
 for(const b of d.blocks){if(!["exercises","quiz","comprehension"].includes(b.kind))continue;
  for(const i of b.items){
   const plan=exercisePlan(b,i);bump("mode:"+plan.mode);
   const a=manifest[d.lessonKey]?.[i.id];const response=a?a.expected.map(x=>x[0]):plan.mode==="ordering"?plan.choices.map(x=>x.id):Array.from({length:plan.slots},()=>plan.mode==="choice"?plan.choices[0].id:"测试");
   const actual=evaluateExercise(b,i,response,a);assert.notEqual(actual.status,"incomplete",d.lessonKey+" "+i.id);
   if(a){assert.equal(exerciseFingerprint(b,i),a.fingerprint);assert.equal(actual.status,"correct");used.add(d.lessonKey+":"+i.id);}
   else assert.ok(["reference","saved"].includes(actual.status));
   bump(actual.status);
  }
 }
}
assert.equal(used.size,Object.values(manifest).reduce((n,x)=>n+Object.keys(x).length,0));
assert.equal(files.length,74);
console.log(JSON.stringify(count,null,2));
