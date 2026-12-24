import {Suspense} from "react";
import {connection} from "next/server";
import {notFound} from "next/navigation";
import {createHash} from "node:crypto";
import {readFile,stat} from "node:fs/promises";
import path from "node:path";
import {AdaptiveLessonRenderer} from "@/components/curriculum/AdaptiveLessonRenderer";
import {PrivatePreviewProgressProvider} from "@/components/curriculum/CurriculumProgress";
import type {Approval} from "@/core/curriculum/exercise-policy";
import type {LessonV2} from "@/core/curriculum/lesson-v2";
import {verifiedReadingAudio,type ReadingAudio} from "@/core/curriculum/reading-karaoke";
import {mergeApprovedV79Corrections} from "@/core/curriculum/v79-rejection-corrections";
import {loadPresentation} from "./presentation-server";
import {loadAudioLibrary} from "./audio-library-server";
import {loadContextAudio} from "./context-audio-server";
import type {ContextAudio} from "@/core/curriculum/context-audio";
import type {ExternalAudioCredit} from "@/core/curriculum/external-audio-server";
async function Preview({params}:{params:Promise<{volume:string;lesson:string}>}){
 // Private local preview only, explicitly configured; never publish textbook data.
 if(process.env.NODE_ENV!=="development"||!process.env.CURRICULUM_PREVIEW_DIR)notFound();
 await connection();
 const {volume,lesson}=await params;
 if(!/^[1-6]$/.test(volume)||!/^\d{1,2}$/.test(lesson)||Number(lesson)<1||String(Number(lesson))!==lesson)notFound();
 const name="hanyu-v"+volume+"-l"+lesson+".json",expected="hanyu/v"+volume+"/l"+lesson;
 let data:LessonV2;
 try{const record=JSON.parse(await readFile(path.resolve(process.env.CURRICULUM_PREVIEW_DIR,name),"utf8"));data=record.draft;if(data.schemaVersion!==2||data.lessonKey!==expected||!Array.isArray(data.blocks))notFound();}catch{notFound();}
 let approvals:Record<string,Approval>={};
 try {const manifest=JSON.parse(await readFile(path.resolve(process.env.CURRICULUM_PREVIEW_DIR,"grading-approvals.json"),"utf8"));approvals=manifest[expected]??{};}catch{/* absent or malformed manifest: fail closed */}
 let extra:Awaited<ReturnType<typeof loadPresentation>>;
 try{extra=await loadPresentation(process.env.CURRICULUM_PREVIEW_DIR,data);}catch{return <div role="alert" className="p-6">Không thể xác minh học liệu đính kèm. Kiểm tra checkpoint riêng tư rồi tải lại trang.</div>;}
 let fullTrack:string|undefined;
 if(/^[1-6]$/.test(volume)){
  try{const s=await stat(path.resolve(process.cwd(),"..","_private-curriculum","textbook-audio","hanyu","v"+volume,"l"+lesson+".mp3"));if(s.isFile()&&s.size>0)fullTrack="/api/private-lesson-track/l"+lesson+"?v="+volume;}catch{/* no source file */}
 }
 let audio:ReadingAudio|undefined;
 let approvedCorrectionIds:string[]=[];
 if(fullTrack)try{
  const base=path.resolve(process.cwd(),"..","_private-curriculum");
  const trackFile=path.join(base,"textbook-audio","hanyu","v"+volume,"l"+lesson+".mp3");
  const digest=createHash("sha256").update(await readFile(trackFile)).digest("hex");
  const raw=JSON.parse(await readFile(path.join(base,"v76-reading-karaoke","v"+volume+"-l"+lesson+".json"),"utf8"));
  const merged=process.env.NODE_ENV==="development"?mergeApprovedV79Corrections(data,raw,JSON.parse(await readFile(path.join(base,"v79-eight-rejection-corrections.json"),"utf8")),JSON.parse(await readFile(path.join(base,"v79-human-integration-approval.json"),"utf8")),digest,createHash("sha256").update(await readFile(path.join(base,"v79-eight-rejection-corrections.json"))).digest("hex")):undefined;
  if(merged){data=merged.lesson;approvedCorrectionIds=merged.approvedCorrectionIds;audio=verifiedReadingAudio(data,fullTrack,digest,merged.sidecar);}
  else audio=verifiedReadingAudio(data,fullTrack,digest,raw);
 }catch{/* optional sidecar absent or invalid: fail closed */}
 const candidateClips:Record<string,string>={};
 let contextAudio:Record<string,ContextAudio>={};
 let candidateLabels:Record<string,"shared"|"synthetic"|"external">={};
 const externalCredits:Record<string,ExternalAudioCredit>={};
 if(fullTrack)try{
  const base=path.resolve(process.cwd(),"..","_private-curriculum");
  const m=JSON.parse(await readFile(path.join(base,"v7-candidate-clips","v"+volume+"-l"+lesson,"manifest.json"),"utf8"));
  const hash=createHash("sha256").update(await readFile(path.join(base,"textbook-audio","hanyu","v"+volume,"l"+lesson+".mp3"))).digest("hex");
  if(m.lessonKey===expected&&hash===m.sourceSha256){
   for(const b of data.blocks)if(b.kind==="reading"||b.kind==="vocabulary")for(const i of b.items){
    const c=m.items[i.id];
    if(c&&c.status==="asr-candidate"&&c.hanzi===i.hanzi&&c.kind===b.kind&&/^b[0-9]+-i[0-9]+$/.test(i.id))candidateClips[i.id]=fullTrack+"&clip="+i.id;
   }
  }
   // Same-lesson references reuse existing candidate audio, not new clips.
   try {
    const inventory=JSON.parse(await readFile(path.join(base,"v73-structure","v"+volume+"-l"+lesson+".json"),"utf8"));
    if(inventory.lessonKey===expected&&inventory.sourceSha256===hash&&m.lessonKey===expected&&m.sourceSha256===hash){
     const items=new Map(data.blocks.filter(b=>b.kind==="reading"||b.kind==="vocabulary").flatMap(b=>b.items.map(i=>[i.id,{kind:b.kind,item:i}] as const)));
     const phon=(s:string|undefined)=>s?.normalize("NFC").toLowerCase().replace(/\s+/g,"")??"";
     const direct=new Set(Object.keys(candidateClips));
     for(const [id,sourceId] of Object.entries(inventory.aliases??{})){
      if(typeof sourceId!=="string"||candidateClips[id]||!direct.has(sourceId))continue;
      const a=items.get(id),b=items.get(sourceId);
      if(!a||!b||a.kind!==b.kind||!a.item.hanzi||a.item.hanzi.normalize("NFC").trim()!==b.item.hanzi?.normalize("NFC").trim()||!phon(a.item.pinyin)||phon(a.item.pinyin)!==phon(b.item.pinyin))continue;
      candidateClips[id]=candidateClips[sourceId];
     }
    }
   }catch{/* optional reference inventory unavailable: retain direct candidates */}
  try{candidateLabels=await loadAudioLibrary(base,process.env.CURRICULUM_PREVIEW_DIR,data,hash,candidateClips,externalCredits);}catch{/* optional library absent */}
  try{contextAudio=await loadContextAudio(base,process.env.CURRICULUM_PREVIEW_DIR,data,hash,Object.fromEntries(Object.entries(candidateClips).filter(([id])=>externalCredits[id]?.sourceKind!=="pinyin-syllable")));}catch{/* optional context index absent */}
 }catch{/* candidate audio absent or invalid; no button */}
 return <PrivatePreviewProgressProvider><AdaptiveLessonRenderer lesson={data} audio={audio} approvedCorrectionIds={approvedCorrectionIds} preview approvals={approvals} fullTrack={fullTrack} candidateClips={candidateClips} candidateLabels={candidateLabels} externalCredits={externalCredits} contextAudio={contextAudio} {...extra}/></PrivatePreviewProgressProvider>;
}

export default function Page(props:{params:Promise<{volume:string;lesson:string}>}){return <Suspense fallback={<p>Đang mở bản nháp…</p>}><Preview {...props}/></Suspense>;}
