import {readFile} from "node:fs/promises";
import path from "node:path";
import {createHash} from "node:crypto";
import type {LessonV2} from "@/core/curriculum/lesson-v2";
import type {ContextAudio} from "@/core/curriculum/context-audio";
import type {CandidateClipManifest} from "./audio-library-server";
const id=/^b[0-9]+(?:-supplement)?-i[0-9]+$/;
const lessonTag=/^v([1-6])-l([1-9][0-9]?)$/;
const sha=(x:Buffer)=>createHash("sha256").update(x).digest("hex");
export async function loadContextAudio(base:string,previewDir:string,data:LessonV2,sourceHash:string,clips:Record<string,string>):Promise<Record<string,ContextAudio>>{
 const match=/^hanyu\/v([1-6])\/l([1-9][0-9]?)$/.exec(data.lessonKey);
 const out:Record<string,ContextAudio>={};
 if(!match)return out;
 const tag="v"+match[1]+"-l"+match[2];
 const inv=JSON.parse(await readFile(path.join(base,"v74-context-cross",tag+".json"),"utf8"));
 if(inv.lessonKey!==data.lessonKey||inv.sourceSha256!==sourceHash)return out;
 const vocab=new Map(data.blocks.filter(b=>b.kind==="vocabulary").flatMap(b=>b.items.map(i=>[i.id,i] as const)));
 const cache=new Map<string,Promise<{draft:LessonV2;manifest:CandidateClipManifest;hash:string}>>();
 function donor(dk:string,vol:string,les:string){
  if(!cache.has(dk))cache.set(dk,(async()=>{
   const draft=dk===tag?data:JSON.parse(await readFile(path.join(previewDir,"hanyu-"+dk+".json"),"utf8")).draft as LessonV2;
   const manifest=JSON.parse(await readFile(path.join(base,"v7-candidate-clips",dk,"manifest.json"),"utf8"));
   const hash=dk===tag?sourceHash:sha(await readFile(path.join(base,"textbook-audio","hanyu","v"+vol,"l"+les+".mp3")));
   return {draft,manifest,hash};
  })());return cache.get(dk)!;
 }
 for(const [iid,e] of Object.entries(inv.references??{}) as [string,{itemId:string;donorLessonTag:string;donorLessonKey:string;word:string;wordPinyin:string;sentence:string;sentencePinyin:string;offset:number;clipSha256:string;sourceSha256:string;toneVerified:boolean;referenceCheck:string;boundaryCheck?:string;meaningVerified?:boolean;partialContext?:boolean;specialCheck?:string;targetHanzi?:string;targetPinyin?:string}][]){
  if(!id.test(iid)||!e||!id.test(e.itemId)||clips[iid]||e.toneVerified!==false||e.referenceCheck!=="lexical-tone-and-phone-exact")continue;
  if(typeof e.word!=="string"||!e.word)continue;
  if(e.word.length===1&&(!["unique-written-pinyin-word-token","icu-and-unique-written-pinyin-token"].includes(e.boundaryCheck??"")||e.meaningVerified!==false))continue;
  if(e.partialContext===true&&(!["structure","title","variant","full-sentence"].includes(e.specialCheck??"")||e.meaningVerified!==false))continue;
  const dm=lessonTag.exec(e.donorLessonTag);if(!dm)continue;
  const dk=e.donorLessonTag,expected="hanyu/v"+dm[1]+"/l"+dm[2];
  const word=vocab.get(iid);
  if(!word||e.donorLessonKey!==expected)continue;
  if(e.partialContext===true?(word.hanzi!==e.targetHanzi||word.pinyin!==e.targetPinyin||e.wordPinyin!==e.targetPinyin):(word.hanzi!==e.word||word.pinyin!==e.wordPinyin))continue;
  if(!Number.isInteger(e.offset)||e.offset<0||e.sentence.slice(e.offset,e.offset+e.word.length)!==e.word||e.sentence.indexOf(e.word)!==e.offset||e.sentence.lastIndexOf(e.word)!==e.offset)continue;
  try{
   const {draft,manifest:m,hash}=await donor(dk,dm[1],dm[2]);
   if(draft.lessonKey!==expected||m.lessonKey!==expected||m.sourceSha256!==hash||hash!==e.sourceSha256)continue;
   const sentence=draft.blocks.filter(b=>b.kind==="reading").flatMap(b=>b.items).find(i=>i.id===e.itemId),clip=m.items[e.itemId];
   if(!sentence||!clip||sentence.hanzi!==e.sentence||sentence.pinyin!==e.sentencePinyin||clip.hanzi!==e.sentence||clip.kind!=="reading"||clip.status!=="asr-candidate"||clip.file!==e.itemId+".wav"||clip.sha256!==e.clipSha256)continue;
   const bytes=await readFile(path.join(base,"v7-candidate-clips",dk,clip.file));
   if(bytes.length!==clip.bytes||sha(bytes)!==clip.sha256)continue;
   out[iid]={sentence:e.sentence,pinyin:e.sentencePinyin,meaning:sentence.meaning,word:e.word,offset:e.offset,src:"/api/private-lesson-track/l"+dm[2]+"?v="+dm[1]+"&clip="+e.itemId,characterContext:e.word.length===1,partialContext:e.partialContext===true,sourceLabel:dk===tag?"Cùng bài":"Quyển "+dm[1]+" · Bài "+dm[2]};
  }catch{/* fail closed */}
 }
 return out;
}
