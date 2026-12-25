import {readFile} from "node:fs/promises";
import {createHash} from "node:crypto";
import path from "node:path";
import {mergeApprovedV79Corrections} from "../src/core/curriculum/v79-rejection-corrections";
import {verifiedReadingAudio} from "../src/core/curriculum/reading-karaoke";
async function main(){
 const R=path.resolve(process.cwd(),"..","_private-curriculum");
 const m=JSON.parse(await readFile(path.join(R,"v79-eight-rejection-corrections.json"),"utf8"));
 const a=JSON.parse(await readFile(path.join(R,"v79-human-integration-approval.json"),"utf8"));
 const sha=createHash("sha256").update(await readFile(path.join(R,"v79-eight-rejection-corrections.json"))).digest("hex");
 for(const tag of ["v1-l11","v2-l26","v2-l29","v3-l10","v4-l14","v4-l19","v5-l10"]){
  const [v,l]=tag.slice(1).split("-l");
  const rec=JSON.parse(await readFile(path.join(R,"local-curriculum-rc2","hanyu-v"+v+"-l"+l+".json"),"utf8"));
  const dig=createHash("sha256").update(await readFile(path.join(R,"textbook-audio","hanyu","v"+v,"l"+l+".mp3"))).digest("hex");
  const side=JSON.parse(await readFile(path.join(R,"v76-reading-karaoke",tag+".json"),"utf8"));
  const merge=mergeApprovedV79Corrections(rec.draft,side,m,a,dig,sha);
  if(!merge)throw new Error("merge "+tag);
  const audio=verifiedReadingAudio(merge.lesson,"/api/test",dig,merge.sidecar);
  if(!audio)throw new Error("audio "+tag);
  const ids=merge.approvedCorrectionIds.map(id=>{const c=audio.cues.find(x=>x.itemId===id);return id+":"+(c?.tokens.length??"missing")}).join(",");
  console.log(JSON.stringify({tag,ids,totalCues:audio.cues.length}));
 }
}
main().catch(e=>{console.error(e);process.exit(1)});
