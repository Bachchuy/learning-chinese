import type {LessonV2,VerifiedAudio} from "./lesson-v2";

export type ReadingAudio=VerifiedAudio&{firstVocabularyMs:number|null};
type Sidecar={schemaVersion:number;lessonKey:string;sourceSha256:string;firstVocabularyMs?:number|null;cues:unknown};
type Cue=VerifiedAudio["cues"][number];
const hanziOnly=(s:string)=>Array.from(s).filter(c=>/[\p{Script=Han}]/u.test(c)).join("");
const validNum=(n:unknown)=>typeof n==="number"&&Number.isFinite(n)&&n>=0;
const pinyinCompact=(s:string)=>s.normalize("NFC").toLowerCase().replace(/[^\p{L}]/gu,"");
export function verifiedReadingAudio(lesson:LessonV2,src:string,sourceSha256:string,raw:unknown):ReadingAudio|undefined{
 if(!raw||typeof raw!=="object")return;
 const sidecar=raw as Sidecar;
 if(sidecar.schemaVersion!==1||sidecar.lessonKey!==lesson.lessonKey||sidecar.sourceSha256!==sourceSha256||!Array.isArray(sidecar.cues))return;
 if(sidecar.firstVocabularyMs!==null&&sidecar.firstVocabularyMs!==undefined&&!validNum(sidecar.firstVocabularyMs))return;
 const items=new Map(lesson.blocks.filter(b=>b.kind==="reading").flatMap(b=>b.items.map(i=>[i.id,i] as const)));
 const cues:Cue[]=[];
 const ids=new Set<string>();
 for(const value of sidecar.cues){
  if(!value||typeof value!=="object")continue;
  const c=value as Cue;
  const item=items.get(c.itemId);
  if(!item?.hanzi||ids.has(c.itemId)||!validNum(c.startMs)||!validNum(c.endMs)||c.endMs<=c.startMs)continue;
  if(!Array.isArray(c.tokens))continue;
  const expected=hanziOnly(item.hanzi);
  const py=pinyinCompact(item.pinyin??""), tokenPinyin=pinyinCompact(c.tokens.map(t=>t?.pinyin??"").join(""));
  let previous=c.startMs;
  const correct=c.tokens.length>0&&c.tokens.map(t=>t?.text).join("")===expected&&tokenPinyin===py&&c.tokens.every(t=>{
   if(!t||typeof t.text!=="string"||hanziOnly(t.text)!==t.text||!validNum(t.startMs)||!validNum(t.endMs)||t.startMs<previous||t.endMs<=t.startMs||t.endMs>c.endMs)return false;
   previous=t.endMs;
   return true;
  });
  cues.push({itemId:c.itemId,startMs:c.startMs,endMs:c.endMs,tokens:correct?c.tokens.map(t=>({text:t.text,pinyin:t.pinyin,startMs:t.startMs,endMs:t.endMs})):[]});
  ids.add(c.itemId);
 }
 if(!cues.length)return;
 return {src,durationMs:Math.max(...cues.map(c=>c.endMs)),verified:true,cues,firstVocabularyMs:sidecar.firstVocabularyMs??null};
}
export function readingSequence(audio:ReadingAudio|undefined):Cue[]{
 if(!audio)return [];
 const bounded=[...audio.cues].filter(c=>audio.firstVocabularyMs===null||c.endMs<=audio.firstVocabularyMs).sort((a,b)=>a.startMs-b.startMs);
 const chosen:Cue[]=[];
 for(const cue of bounded)if(!chosen.length||cue.startMs>=chosen[chosen.length-1].endMs)chosen.push(cue);
 return chosen;
}
