import {readFile} from "node:fs/promises";
import {createHash} from "node:crypto";
import path from "node:path";
import {mergeApprovedV79Corrections} from "../src/core/curriculum/v79-rejection-corrections";
async function main(){
 const R=path.resolve(process.cwd(),"..","_private-curriculum");
 const m=JSON.parse(await readFile(path.join(R,"v79-eight-rejection-corrections.json"),"utf8"));
 const a=JSON.parse(await readFile(path.join(R,"v79-human-integration-approval.json"),"utf8"));
 const sha=createHash("sha256").update(await readFile(path.join(R,"v79-eight-rejection-corrections.json"))).digest("hex");
 const tags:Array<{tag:string;itemId:string;mergedContinuationIds?:string[]}> = m.items;
 for(const tag of [...new Set(tags.map(x=>x.tag))]){
  const [v,l]=tag.slice(1).split("-l");
  const rec=JSON.parse(await readFile(path.join(R,"local-curriculum-rc2","hanyu-v"+v+"-l"+l+".json"),"utf8"));
  const track=await readFile(path.join(R,"textbook-audio","hanyu","v"+v,"l"+l+".mp3"));
  const dig=createHash("sha256").update(track).digest("hex");
  const side=JSON.parse(await readFile(path.join(R,"v76-reading-karaoke",tag+".json"),"utf8"));
  const result=mergeApprovedV79Corrections(rec.draft,side,m,a,dig,sha);
  if(!result)throw new Error("merge failed "+tag);
  const readingItems=result.lesson.blocks.filter(b=>b.kind==="reading").flatMap(b=>b.items);
  const correctedIds=result.approvedCorrectionIds;
  const missing=correctedIds.filter(id=>!readingItems.some(i=>i.id===id));
  const merged=tags.filter(x=>x.tag===tag).flatMap(x=>x.mergedContinuationIds??[]);
  const stillPresent=merged.filter(id=>readingItems.some(i=>i.id===id));
  console.log(JSON.stringify({tag,correctedIds,missing,merged,foldsStillPresent:stillPresent,readingItems:readingItems.length,cues:(result.sidecar.cues as unknown[]).length}));
 }
}
main().catch(e=>{console.error(e);process.exit(1)});
