import {readFile} from "node:fs/promises";
import path from "node:path";
import {createHash} from "node:crypto";
import type {LessonV2} from "./lesson-v2";
import {verifiedReadingAudio,type ReadingAudio} from "./reading-karaoke";
import {mergeApprovedV79Corrections} from "./v79-rejection-corrections";

const ranges=[[1,15],[16,30],[1,10],[11,20],[1,13],[14,26]] as const;
const publicV79Root=path.join(process.cwd(),"src","core","curriculum","v79-data");
export type V79Lesson={lesson:LessonV2;audio?:ReadingAudio;approvedCorrectionIds:string[]};
export async function loadV79Lesson(volume:number,lesson:number,source?:string):Promise<V79Lesson|undefined>{
 if(!Number.isInteger(volume)||volume<1||volume>6||!Number.isInteger(lesson))return;
 const [min,max]=ranges[volume-1];if(lesson<min||lesson>max)return;
 const tag="v"+volume+"-l"+lesson,expected="hanyu/v"+volume+"/l"+lesson;
 let data:LessonV2;
 try{const record=JSON.parse(await readFile(path.join(publicV79Root,"drafts","hanyu-"+tag+".json"),"utf8"));data=record.draft;if(data?.schemaVersion!==2||data.lessonKey!==expected||!Array.isArray(data.blocks))return;}catch{return;}
 let audio:ReadingAudio|undefined;let approvedCorrectionIds:string[]=[];
 try{
  const track=await readFile(path.join(process.cwd(),"public","audio","hanyu-v79","hanyu","v"+volume,"l"+lesson+".mp3"));
  const digest=createHash("sha256").update(track).digest("hex");
  const sidecar=JSON.parse(await readFile(path.join(publicV79Root,"sidecars",tag+".json"),"utf8"));
  const manifestBytes=await readFile(path.join(publicV79Root,"v79-eight-rejection-corrections.json"));
  const manifest=JSON.parse(manifestBytes.toString("utf8"));
  const manifestSha=createHash("sha256").update(manifestBytes).digest("hex");
  const approval=JSON.parse(await readFile(path.join(publicV79Root,"v79-human-integration-approval.json"),"utf8"));
  const merged=mergeApprovedV79Corrections(data,sidecar,manifest,approval,digest,manifestSha);
  const src=source??("/audio/hanyu-v79/hanyu/v"+volume+"/l"+lesson+".mp3");
  if(merged){data=merged.lesson;audio=verifiedReadingAudio(data,src,digest,merged.sidecar);approvedCorrectionIds=merged.approvedCorrectionIds;}
  else audio=verifiedReadingAudio(data,src,digest,sidecar);
 }catch{/* optional audio: text remains available without karaoke */}
 return {lesson:data,audio,approvedCorrectionIds};
}
