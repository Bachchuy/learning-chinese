import {createHash} from "node:crypto";
import {execFile} from "node:child_process";
import {promisify} from "node:util";
import {copyFile,mkdir,readFile,writeFile} from "node:fs/promises";
import path from "node:path";
import type {LessonV2,LessonBlock,LessonItem} from "../src/core/curriculum/lesson-v2";
import type {LessonPresentation,ItemPresentation} from "../src/core/curriculum/presentation";
import {mergeApprovedV79Corrections} from "../src/core/curriculum/v79-rejection-corrections";

type RawPresentation={role?:ItemPresentation["role"];category?:string;target?:string|null;images?:Array<{file:string;width:number;height:number;label:string;role:ItemPresentation["images"] extends (infer I)[]|undefined?I extends {role:infer R}?R:never:"question"|"context"}>};
type ImageEntry={lesson:string;item:string;path:string;sha256:string;width:number;height:number};
type Correction={tag:string};
type CorrectionManifest={items:Correction[]};
type ApprovalManifest={kind:string;version:number;correctionManifestSha256:string;items:Array<{tag:string;itemId:string;decision:string;decidedAt:string;approvalScope:string}>};
type ClipRow={lesson:string;itemId:string;kind:string;source:string;start:string;end:string;score:string;sha256:string;bytes:string;hanzi:string};
type Sidecar={schemaVersion:number;lessonKey:string;sourceSha256:string;firstVocabularyMs?:number|null;cues:unknown[]};
type TrackEntry={key:string;sha256:string;bytes:number};
type ClipEntry={key:string;sha256:string;bytes:number;kind:string};
type MediaManifest={schemaVersion:1;tracks:Record<string,TrackEntry>;clips:Record<string,Record<string,ClipEntry>>};
type CatalogEntry={volume:number;lesson:number;lessonKey:string;titleHanzi:string;titleVi:string};
type UploadEntry={key:string;localPath:string;sha256:string;bytes:number;contentType:string};

const repo=process.cwd();
const execFileAsync=promisify(execFile);
const clipMp3Dir=path.join(repo,".release/clip-mp3");
const args=process.argv.slice(2),verify=args.includes("--verify"),sourceArg=args.indexOf("--source");
const root=path.resolve(sourceArg>=0?args[sourceArg+1]??"":path.join(repo,"..","_private-curriculum"));
const out=path.join(repo,"src/core/curriculum/hanyu-data"),imagesOut=path.join(repo,"public/curriculum/hanyu/images");
const ranges=[[1,15],[16,30],[1,10],[11,20],[1,13],[14,26]] as const;
const sha=(b:Buffer)=>createHash("sha256").update(b).digest("hex"),json=(v:unknown)=>JSON.stringify(v,null,2)+"\n";
const readJson=async<T>(p:string):Promise<T>=>JSON.parse(await readFile(p,"utf8")) as T;
const outputs=new Map<string,string>(),copies:Array<{src:string;dst:string;hash:string}>=[];
const upload=new Map<string,UploadEntry>();
const addUpload=(key:string,file:string,bytes:Buffer,contentType:string)=>{
 const entry:UploadEntry={key,localPath:file,sha256:sha(bytes),bytes:bytes.length,contentType},old=upload.get(key);
 if(old&&old.sha256!==entry.sha256)throw Error(`conflicting object key ${key}`);
 upload.set(key,entry);
};
const volumeOf=(tag:string)=>Number(/^v([1-6])-/.exec(tag)?.[1]);
function lessonTag(v:number,l:number){return `v${v}-l${l}`;}
function parseCsv(text:string){
 const rows:string[][]=[];let row:string[]=[],field="",quoted=false;
 for(let i=0;i<text.length;i++){
  const c=text[i];
  if(quoted){if(c==='"'&&text[i+1]==='"'){field+='"';i++;}else if(c==='"')quoted=false;else field+=c;continue;}
  if(c==='"'&&field===""){quoted=true;continue;}
  if(c===","){row.push(field);field="";continue;}
  if(c==="\n"||c==="\r"){if(c==="\r"&&text[i+1]==="\n")i++;row.push(field);field="";if(row.some(x=>x!==""))rows.push(row);row=[];continue;}
  field+=c;
 }
 if(quoted)throw Error("unterminated quoted CSV field");
 if(field!==""||row.length){row.push(field);if(row.some(x=>x!==""))rows.push(row);}
 return rows;
}
async function main(){
 const corrections=await readJson<CorrectionManifest>(path.join(repo,"src/core/curriculum/v79-data/v79-eight-rejection-corrections.json"));
 const approval=await readJson<ApprovalManifest>(path.join(repo,"src/core/curriculum/v79-data/v79-human-integration-approval.json"));
 const correctionBytes=await readFile(path.join(repo,"src/core/curriculum/v79-data/v79-eight-rejection-corrections.json"));
 const correctionHash=sha(correctionBytes);
 const allPresentation=await readJson<Record<string,Record<string,RawPresentation>>>(path.join(root,"local-curriculum-rc2/v6-presentation.json"));
 const allNotes=await readJson<Record<string,Record<string,string>>>(path.join(root,"local-curriculum-rc2/v6-block-notes.json"));
 const allApprovals=await readJson<Record<string,Record<string,import("../src/core/curriculum/exercise-policy").Approval>>>(path.join(root,"local-curriculum-rc2/grading-approvals.json"));
 const imageManifest=await readJson<ImageEntry[]>(path.join(root,"local-curriculum-rc2/cc06-visual-manifest.json"));
 const manifest:MediaManifest={schemaVersion:1,tracks:{},clips:{}};
 let lessonCount=0,sidecarCount=0,crossRefs=0,imageCount=0,mediaBytes=0,outputBytes=0;
 const catalog:CatalogEntry[]=[],seenImages=new Set<string>();
 for(let v=1;v<=6;v++)for(let l=ranges[v-1][0];l<=ranges[v-1][1];l++){
  const tag=lessonTag(v,l),key=`hanyu/v${v}/l${l}`,record=await readJson<{draft:LessonV2}>(path.join(root,"local-curriculum-rc2",`hanyu-v${v}-l${l}.json`)),lesson=record.draft;
  if(lesson?.schemaVersion!==2||lesson.lessonKey!==key||!Array.isArray(lesson.blocks))throw Error(`invalid lesson ${tag}`);
  const trackPath=path.join(root,"textbook-audio/hanyu",`v${v}`,`l${l}.mp3`),track=await readFile(trackPath),trackSha=sha(track);
  const rawSide=await readJson<Sidecar>(path.join(root,"v76-reading-karaoke",`${tag}.json`));
  if(rawSide.schemaVersion!==1||rawSide.lessonKey!==key||rawSide.sourceSha256!==trackSha||!Array.isArray(rawSide.cues))throw Error(`invalid sidecar ${tag}`);
  let finalLesson=lesson,finalSide:Sidecar=rawSide,approvedCorrectionIds:string[]=[];
  if(corrections.items.some(x=>x.tag===tag)){const merged=mergeApprovedV79Corrections(lesson,rawSide,corrections,approval,trackSha,correctionHash);if(!merged)throw Error(`V79 correction validation failed ${tag}`);finalLesson=merged.lesson;finalSide=merged.sidecar;approvedCorrectionIds=merged.approvedCorrectionIds;}
  const ids=new Set(finalLesson.blocks.flatMap((b:LessonBlock)=>b.items.map((i:LessonItem)=>i.id)));
  const rawPres=allPresentation[key]??{},presentation:LessonPresentation={};
  for(const [id,meta] of Object.entries(rawPres)){
   if(!ids.has(id)||meta.target&&!ids.has(meta.target))throw Error(`invalid presentation ref ${key}/${id}`);
   const item:ItemPresentation={role:meta.role,category:meta.category,target:meta.target};
   if(meta.images){item.images=[];for(const im of meta.images){const rel=`cc06-visual-assets/${im.file}`,entry=imageManifest.find(x=>x.lesson===key&&x.item===id&&x.path===rel&&x.width===im.width&&x.height===im.height);if(!entry)throw Error(`image manifest mismatch ${key}/${id}/${im.file}`);const src=path.join(root,"local-curriculum-rc2",rel),bytes=await readFile(src);if(bytes.length>2_000_000||sha(bytes)!==entry.sha256)throw Error(`image digest mismatch ${im.file}`);const dst=path.join(imagesOut,im.file);if(!seenImages.has(im.file)){copies.push({src,dst,hash:entry.sha256});seenImages.add(im.file);imageCount++;}item.images.push({src:`/curriculum/hanyu/images/${im.file}`,label:im.label,width:im.width,height:im.height,role:im.role});}}
   presentation[id]=item;
  }
  const packed={schemaVersion:1,lesson:finalLesson,sidecar:finalSide,approvedCorrectionIds,presentation,notes:allNotes[key]??{},approvals:allApprovals[key]??{}};
  catalog.push({volume:v,lesson:l,lessonKey:key,titleHanzi:finalLesson.titleHanzi,titleVi:finalLesson.titleVi});
  outputs.set(path.join(out,"lessons",`${tag}.json`),json(packed));outputs.set(path.join(out,"sidecars",`${tag}.json`),json(finalSide));lessonCount++;sidecarCount++;
  const trackKey=`audio/hanyu/v${v}/l${l}.mp3`;manifest.tracks[tag]={key:trackKey,sha256:trackSha,bytes:track.length};addUpload(trackKey,trackPath,track,"audio/mpeg");mediaBytes+=track.length;
 }
 const csv=await readFile(path.join(root,"rc2-6vol-final/new-clips.csv"),"utf8"),parsed=parseCsv(csv.replace(/^\uFEFF/,"")),headers=parsed.shift()!;
 if(headers.join(",")!=="lesson,itemId,kind,source,start,end,score,sha256,bytes,hanzi")throw Error("unexpected approved clips CSV header");
 const clips=parsed.map(parts=>Object.fromEntries(headers.map((h,i)=>[h,parts[i]??""]))) as ClipRow[];
 if(clips.length!==937)throw Error(`expected 937 approved clips, got ${clips.length}`);
 const clipFiles=await import("node:fs/promises").then(fs=>fs.readdir(path.join(root,"v7-candidate-clips"),{recursive:true})),byHash=new Map<string,string>();
 for(const rel of clipFiles){if(typeof rel!=="string"||!rel.toLowerCase().endsWith(".wav"))continue;const file=path.join(root,"v7-candidate-clips",rel),data=await readFile(file),h=sha(data);if(!byHash.has(h))byHash.set(h,file);}
 for(const row of clips){const tag=row.lesson,id=row.itemId,expectedBytes=row.bytes?Number(row.bytes):NaN,expectedSha=row.sha256,isCross=row.source.startsWith("cross-ref:");let file=path.join(root,"v7-candidate-clips",tag,`${id}.wav`),data:Buffer;
  try{data=await readFile(file);}catch{if(!isCross)throw Error(`approved clip missing ${tag}/${id}`);const found=byHash.get(expectedSha);if(!found)throw Error(`cross-ref SHA missing ${tag}/${id}`);file=found;data=await readFile(file);crossRefs++;}
  if(sha(data)!==expectedSha||(!isCross&&data.length!==expectedBytes))throw Error(`approved clip digest mismatch ${tag}/${id}`);
  const v=volumeOf(tag);if(!v)throw Error(`invalid clip lesson ${tag}`);const mp3=path.join(clipMp3Dir,tag,`${id}.mp3`),key=`clips/hanyu/${tag}/${id}.mp3`;await mkdir(path.dirname(mp3),{recursive:true});await execFileAsync("ffmpeg",["-y","-loglevel","error","-i",file,"-map_metadata","-1","-vn","-ac","1","-codec:a","libmp3lame","-b:a","48k",mp3],{windowsHide:true});const encoded=await readFile(mp3);
  manifest.clips[tag]??={};manifest.clips[tag][id]={key,sha256:sha(encoded),bytes:encoded.length,kind:row.kind};addUpload(key,mp3,encoded,"audio/mpeg");mediaBytes+=encoded.length;
 }
 if(lessonCount!==76||sidecarCount!==76||crossRefs!==12||imageCount!==42)throw Error(`release count mismatch lessons=${lessonCount} sidecars=${sidecarCount} crossRefs=${crossRefs} images=${imageCount}`);
 outputs.set(path.join(out,"media-manifest.json"),json(manifest));outputs.set(path.join(out,"catalog.json"),json(catalog));
 outputs.set(path.join(repo,".release/hanyu-upload-map.json"),json([...upload.values()]));
 for(const x of outputs.values())outputBytes+=Buffer.byteLength(x);
 if(verify){for(const [file,content] of outputs){const actual=await readFile(file,"utf8");if(actual!==content)throw Error(`generated file mismatch: ${path.relative(repo,file)}`);}for(const c of copies){const b=await readFile(c.dst);if(sha(b)!==c.hash)throw Error(`image mismatch: ${path.basename(c.dst)}`);}}
 else{for(const c of copies){await mkdir(path.dirname(c.dst),{recursive:true});await copyFile(c.src,c.dst);}for(const [file,content] of outputs){await mkdir(path.dirname(file),{recursive:true});await writeFile(file,content,"utf8");}}
 console.log(JSON.stringify({mode:verify?"verify":"build",lessonCount,sidecarCount,trackCount:Object.keys(manifest.tracks).length,clipCount:upload.size-76,crossRefResolved:crossRefs,imageCount,totalMediaBytes:mediaBytes,totalOutputBytes:outputBytes},null,2));
}
main().catch(e=>{console.error(e instanceof Error?e.message:e);process.exitCode=1;});
