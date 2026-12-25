/* eslint-disable @typescript-eslint/no-require-imports -- local offline Node script */
/* Reading-only, conservative sidecar builder. Does not mutate any source material. */
const fs=require("node:fs"),path=require("node:path"),crypto=require("node:crypto");
const ROOT=path.resolve(__dirname,"..","..","_private-curriculum");
const OUT=path.join(ROOT,"v76-reading-karaoke");
const HAN=/[\u3400-\u9fff\u{20000}-\u{2fa1f}]/u;
const chars=s=>Array.from(s).filter(c=>HAN.test(c));
const syllables=s=>(String(s??"").normalize("NFC").match(/[A-Za-zÀ-ÖØ-öø-ÿĀ-žǍǎǏǐǑǒǓǔǕ-ǜÜü]+/gu)||[]);
const hash=f=>crypto.createHash("sha256").update(fs.readFileSync(f)).digest("hex");
function tokensFor(item,bounds,asr){
 const hanzi=chars(item.hanzi),py=syllables(item.pinyin);
 if(!hanzi.length||hanzi.length!==py.length||!asr||!Array.isArray(asr.rows))return [];
 const words=asr.rows.flatMap(r=>Array.isArray(r.words)?r.words:[])
  .filter(w=>Number.isFinite(w.start)&&Number.isFinite(w.end)&&w.end>w.start&&w.start>=bounds.start-.55&&w.end<=bounds.end+.55)
  .sort((a,b)=>a.start-b.start);
 // Only exact single-Hanzi ASR units: never subdivide multi-character timestamps.
 const eligible=words.filter(w=>chars(w.word).length===1);
 const target=hanzi.join("");
 // A unique, strictly consecutive character run is required.
 const runs=[];
 for(let k=0;k+hanzi.length<=eligible.length;k++){
  const seq=eligible.slice(k,k+hanzi.length);
  if(seq.map(w=>chars(w.word).join("")).join("")!==target)continue;
  if(seq[0].start<bounds.start-.55||seq.at(-1).end>bounds.end+.55)continue;
  if(seq.some((w,j)=>w.end<=w.start||(j&&w.start<seq[j-1].end-.02)))continue;
  // Don't allow a missing/multi-character ASR word inside the match.
  const between=words.filter(w=>w.start>=seq[0].start-.01&&w.end<=seq.at(-1).end+.01);
  if(between.length!==seq.length||between.some((w,j)=>w!==seq[j]))continue;
  runs.push(seq);
 }
 if(runs.length!==1)return [];
 return runs[0].map((w,k)=>({text:hanzi[k],pinyin:py[k],startMs:Math.max(bounds.startMs,Math.round(w.start*1000)),endMs:Math.min(bounds.endMs,Math.round(w.end*1000))}))
  .filter(t=>t.endMs>t.startMs);
}
const tags=fs.readdirSync(path.join(ROOT,"local-curriculum-rc2")).filter(x=>/^hanyu-v[1-6]-l\d+\.json$/.test(x));
let total=0,bounded=0,highlighted=0,errors=[];
fs.mkdirSync(OUT,{recursive:true});
for(const file of tags){
 const tag=file.slice(6,-5),lesson=JSON.parse(fs.readFileSync(path.join(ROOT,"local-curriculum-rc2",file),"utf8")).draft;
 const manifestFile=path.join(ROOT,"v7-candidate-clips",tag,"manifest.json");
 const trackFile=path.join(ROOT,"textbook-audio","hanyu",tag.split("-")[0],"l"+tag.split("-l")[1]+".mp3");
 const asrFile=path.join(ROOT,"v7-asr",tag+".json");
 if(!fs.existsSync(manifestFile)||!fs.existsSync(trackFile)){errors.push(tag+": missing manifest or track");continue}
 const manifest=JSON.parse(fs.readFileSync(manifestFile,"utf8"));
 const sourceSha256=hash(trackFile);
 if(manifest.lessonKey!==lesson.lessonKey||manifest.sourceSha256!==sourceSha256){errors.push(tag+": identity or digest mismatch");continue}
 const asr=fs.existsSync(asrFile)?JSON.parse(fs.readFileSync(asrFile,"utf8")):null;
 const matchingAsr=asr&&asr.sha256===sourceSha256?asr:null;
 const vocabularyStarts=Object.values(manifest.items??{}).filter(x=>x?.kind==="vocabulary"&&Number.isFinite(x.start)&&x.start>=0).map(x=>x.start);
 const firstVocabularyMs=vocabularyStarts.length?Math.round(Math.min(...vocabularyStarts)*1000):null;
 const cues=[];
 for(const block of lesson.blocks.filter(b=>b.kind==="reading"))for(const item of block.items){
  total++;
  const e=manifest.items?.[item.id];
  if(!item.hanzi||!e||e.kind!=="reading"||e.hanzi!==item.hanzi||!Number.isFinite(e.start)||!Number.isFinite(e.end)||e.start<0||e.end<=e.start)continue;
  const startMs=Math.round(e.start*1000),endMs=Math.round(e.end*1000);
  const tok=tokensFor(item,{start:e.start,end:e.end,startMs,endMs},matchingAsr);
  const good=tok.length===chars(item.hanzi).length&&tok.map(t=>t.text).join("")===chars(item.hanzi).join("");
  cues.push({itemId:item.id,startMs,endMs,tokens:good?tok:[]});
  bounded++;if(good)highlighted++;
 }
 const out={schemaVersion:1,lessonKey:lesson.lessonKey,sourceSha256,method:"manifest-human-reviewed-sentence-bounds+conservative-single-Hanzi-ASR",tokensHumanVerified:false,firstVocabularyMs,cues};
 fs.writeFileSync(path.join(OUT,tag+".json"),JSON.stringify(out,null,2)+"\n");
}
console.log(JSON.stringify({files:tags.length,sidecars:fs.readdirSync(OUT).filter(x=>/^v[1-6]-l\d+\.json$/.test(x)).length,readingItems:total,bounded,fullTokenMatches:highlighted,errors},null,2));
if(errors.length)process.exitCode=1;
