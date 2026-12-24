import assert from "node:assert/strict";
import {skills,toneMatrix,sandhi,clipUrl} from "../src/core/curriculum/pronunciation-tutor";
async function main(){
 const urls=[...new Set([...skills.flatMap(s=>[...s.examples,...s.questions.map(q=>q.clip),s.transfer]),...toneMatrix.flatMap(c=>c.clip?[c.clip]:[]),...sandhi.map(x=>x.clip)].map(clipUrl))];
 const failed:string[]=[];for(let i=0;i<urls.length;i+=6){await Promise.all(urls.slice(i,i+6).map(async u=>{try{const r=await fetch("http://127.0.0.1:3107"+u,{cache:"no-store"});const bytes=await r.arrayBuffer();if(!r.ok||r.headers.get("content-type")!=="audio/mpeg"||bytes.byteLength<=0)failed.push(u+" "+r.status);}catch{failed.push(u);}}));}
 assert.deepEqual(failed,[]);console.log("PASS "+urls.length+" distinct private textbook clips");
}
void main().catch(e=>{console.error(e);process.exitCode=1;});
