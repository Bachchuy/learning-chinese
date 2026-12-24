import {readFile} from "node:fs/promises";
import path from "node:path";
import {createHash} from "node:crypto";
import type {LessonV2} from "@/core/curriculum/lesson-v2";
import {externalAudioEntry,externalAudioRegistry,type ExternalAudioCredit} from "@/core/curriculum/external-audio-server";
const phon=(s:string|undefined)=>s?.normalize("NFC").toLowerCase().replace(/\s+/g,"")??"";
const sha=(s:Buffer)=>createHash("sha256").update(s).digest("hex");
export type CandidateClipManifest={
 lessonKey:string;
 sourceSha256:string;
 items:Partial<Record<string,{
  kind:string;status:string;hanzi:string;sha256:string;file:string;bytes:number;
 }>>;
};
const idPattern=/^b[0-9]+(?:-supplement)?-i[0-9]+$/;
export async function loadAudioLibrary(base:string,previewDir:string,data:LessonV2,sourceHash:string,clips:Record<string,string>,externalCredits:Record<string,ExternalAudioCredit>={}){
 const labels:Record<string,"shared"|"synthetic"|"external">={};
 const match=/^hanyu\/v([1-6])\/l(\d{1,2})$/.exec(data.lessonKey);
 if(!match)return labels;
 const tag="v"+match[1]+"-l"+match[2];
 const lib=JSON.parse(await readFile(path.join(base,"v73-library",tag+".json"),"utf8"));
 if(lib.lessonKey!==data.lessonKey||lib.sourceSha256!==sourceHash)return labels;
 const items=new Map(data.blocks.filter(b=>b.kind==="vocabulary").flatMap(b=>b.items.map(i=>[i.id,i] as const)));
 const syntheticItems=new Map(data.blocks.filter(b=>b.kind==="vocabulary"||b.kind==="reading").flatMap(b=>b.items.map(i=>[i.id,i] as const)));
 const cache=new Map<string,Promise<{draft:LessonV2;manifest:CandidateClipManifest}>>();
 const load=(tag:string)=>{
  if(!cache.has(tag))cache.set(tag,(async()=>{
   const draft=JSON.parse(await readFile(path.join(previewDir,"hanyu-"+tag+".json"),"utf8")).draft as LessonV2;
   const manifest=JSON.parse(await readFile(path.join(base,"v7-candidate-clips",tag,"manifest.json"),"utf8"));
   return {draft,manifest};
  })());
  return cache.get(tag)!;
 };
 for(const [id,ref] of Object.entries(lib.references??{}) as [string,{lessonTag:string;lessonKey:string;itemId:string;sourceSha256:string;clipSha256:string}][]){
  if(clips[id]||!idPattern.test(id)||!ref||!idPattern.test(ref.itemId)||!/^v[1-6]-l[1-9][0-9]?$/.test(ref.lessonTag))continue;
  const item=items.get(id);if(!item||!phon(item.pinyin))continue;
  try{
   const {draft,manifest}=await load(ref.lessonTag);
   const src=draft.blocks.filter(b=>b.kind==="vocabulary").flatMap(b=>b.items).find(i=>i.id===ref.itemId);
   const e=manifest.items[ref.itemId];
   if(draft.lessonKey!==ref.lessonKey||manifest.lessonKey!==ref.lessonKey||manifest.sourceSha256!==ref.sourceSha256||!src||src.hanzi!==item.hanzi||phon(src.pinyin)!==phon(item.pinyin)||!e||e.kind!=="vocabulary"||e.status!=="asr-candidate"||e.hanzi!==item.hanzi||e.sha256!==ref.clipSha256||e.file!==ref.itemId+".wav")continue;
   const [vol,lesson]=ref.lessonTag.split("-");
   if(ref.lessonKey!=="hanyu/"+vol+"/"+lesson)continue;
   clips[id]="/api/private-lesson-track/"+lesson+"?v="+vol.slice(1)+"&clip="+ref.itemId;labels[id]="shared";
  }catch{/* missing donor: fail closed */}
 }
 try{
  const m=JSON.parse(await readFile(path.join(base,"v73-synthetic","manifest.json"),"utf8"));
  for(const [id,ref] of Object.entries(lib.synthetic??{}) as [string,{key:string;hanzi:string;pinyin:string}][]){
   if(clips[id]||!idPattern.test(id)||!ref||!(/^[a-f0-9]{64}$/).test(ref.key))continue;
   const i=syntheticItems.get(id),e=m.items[ref.key];
   if(!i||!e||e.status!=="synthetic-candidate"||(e.asrCheck?.exact!==true&&!(e.carrierCheck?.passed===true&&e.carrierCheck?.fullPhraseExact===true&&e.carrierCheck?.cutPhoneEvidence===true&&e.carrierCheck?.pitchScreenPassed===true&&e.carrierCheck?.toneVerified===false))||e.hanzi!==i.hanzi||!phon(i.pinyin)||phon(e.pinyin)!==phon(i.pinyin)||e.file!==ref.key+".wav")continue;
   const bytes=await readFile(path.join(base,"v73-synthetic",e.file));if(bytes.length!==e.bytes||sha(bytes)!==e.sha256)continue;
   clips[id]="/api/private-lesson-track/l"+match[2]+"?v="+match[1]+"&synthetic="+ref.key;labels[id]="synthetic";
  }
 }catch{/* synthetic optional */}
 try{
  const dir=path.join(base,"v75-expanded-native"),registry=JSON.parse(await readFile(path.join(dir,"registry",tag+".json"),"utf8")),manifest=JSON.parse(await readFile(path.join(dir,"manifest.json"),"utf8"));
  if(registry.lessonKey===data.lessonKey&&registry.sourceSha256===sourceHash){
   for(const [id,ref] of Object.entries(registry.references??{}) as [string,{key:string;hanzi:string;pinyin:string}][]){
    if(clips[id]||!idPattern.test(id)||!ref||!(/^[a-f0-9]{64}$/).test(ref.key))continue;
    const i=items.get(id),e=manifest.items[ref.key],donor=/^v([1-6])-l([1-9][0-9]?)$/.exec(e?.sourceLessonTag??"");
    if(!i||!e||!donor||i.hanzi!==ref.hanzi||i.pinyin!==ref.pinyin||e.hanzi!==i.hanzi||e.pinyin!==i.pinyin||e.status!=="expanded-native-candidate"||e.humanVerified!==false||e.toneVerified!==false||e.method!=="two-free-decodes+strict-ZIPA+dictionary-reference"||e.file!==ref.key+".wav")continue;
    if(sha(await readFile(path.join(base,"textbook-audio","hanyu","v"+donor[1],"l"+donor[2]+".mp3")))!==e.sourceSha256)continue;
    const bytes=await readFile(path.join(dir,e.file));if(bytes.length!==e.bytes||sha(bytes)!==e.sha256)continue;
    clips[id]="/api/private-lesson-track/l"+match[2]+"?v="+match[1]+"&expansion="+ref.key;labels[id]="shared";
   }
  }
 }catch{/* optional expansion library; fail closed */}
 try{
  const refs=await externalAudioRegistry(base,tag,data.lessonKey,sourceHash);
  for(const [id,ref] of Object.entries(refs)){
   if(clips[id]||!idPattern.test(id))continue;
   const i=items.get(id);if(!i||i.hanzi!==ref.hanzi||i.pinyin!==ref.pinyin)continue;
   try{
    const {entry:e,credit}=await externalAudioEntry(base,ref.key);
    if(e.hanzi!==i.hanzi||e.pinyin!==phon(i.pinyin))continue;
    clips[id]="/api/private-lesson-track/l"+match[2]+"?v="+match[1]+"&external="+ref.key;labels[id]="external";externalCredits[id]=credit;
   }catch{/* invalid entry */}
  }
 }catch{/* optional external library */}
 return labels;
}
