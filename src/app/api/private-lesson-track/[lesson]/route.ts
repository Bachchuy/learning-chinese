import {createReadStream} from "node:fs";
import {stat,readFile} from "node:fs/promises";
import {createHash} from "node:crypto";
import {join} from "node:path";
import {Readable} from "node:stream";
import {externalAudioEntry,externalAudioRegistry} from "@/core/curriculum/external-audio-server";
export async function GET(request:Request,{params}:{params:Promise<{lesson:string}>}){
 if(process.env.NODE_ENV!=="development"||!process.env.CURRICULUM_PREVIEW_DIR||!["127.0.0.1","localhost"].includes(new URL(request.url).hostname)||!/^(localhost|127\.0\.0\.1)(:\d+)?$/i.test(request.headers.get("host")??"")||request.headers.get("sec-fetch-site")==="cross-site"||!(request.headers.get("x-forwarded-for")??"127.0.0.1").split(",").every(ip=>["127.0.0.1","::1","::ffff:127.0.0.1"].includes(ip.trim())))return new Response(null,{status:404});
 const {lesson}=await params;const volume=new URL(request.url).searchParams.get("v")??"1";
 if(!/^[1-6]$/.test(volume)||!/^l[1-9][0-9]?$/.test(lesson))return new Response(null,{status:404});
 const bounds=[[1,15],[16,30],[1,10],[11,20],[1,13],[14,26]][Number(volume)-1];const n=Number(lesson.slice(1));
 if(n<bounds[0]||n>bounds[1])return new Response(null,{status:404});
 let file=join(process.cwd(),"..","_private-curriculum","textbook-audio","hanyu","v"+volume,lesson+".mp3");
 try{
 let contentType="audio/mpeg";
 const clip=new URL(request.url).searchParams.get("clip");
 const synthetic=new URL(request.url).searchParams.get("synthetic");
 const expansion=new URL(request.url).searchParams.get("expansion");
 const external=new URL(request.url).searchParams.get("external");
 if(external!==null){
  if(clip!==null||synthetic!==null||expansion!==null)return new Response(null,{status:404});
  const base=join(process.cwd(),"..","_private-curriculum");
  const refs=await externalAudioRegistry(base,"v"+volume+"-"+lesson,"hanyu/v"+volume+"/"+lesson,createHash("sha256").update(await readFile(file)).digest("hex"));
  const {entry,file:audio}=await externalAudioEntry(base,external);
  if(!Object.values(refs).some(ref=>ref.key===external&&ref.hanzi===entry.hanzi&&ref.pinyin.normalize("NFC").toLowerCase().replace(/\s+/g,"")===entry.pinyin))return new Response(null,{status:404});
  file=audio;contentType="audio/wav";
 }else if(expansion!==null){
  if(clip!==null||synthetic!==null||!(/^[a-f0-9]{64}$/).test(expansion))return new Response(null,{status:404});
  const base=join(process.cwd(),"..","_private-curriculum"),dir=join(base,"v75-expanded-native");
  const registry=JSON.parse(await readFile(join(dir,"registry","v"+volume+"-"+lesson+".json"),"utf8"));
  if(registry.lessonKey!=="hanyu/v"+volume+"/"+lesson||createHash("sha256").update(await readFile(file)).digest("hex")!==registry.sourceSha256||!Object.values(registry.references??{}).some((x:unknown)=>!!x&&typeof x==="object"&&"key" in x&&x.key===expansion))return new Response(null,{status:404});
  const m=JSON.parse(await readFile(join(dir,"manifest.json"),"utf8")),e=m.items[expansion];
  const donor=/^v([1-6])-l([1-9][0-9]?)$/.exec(e?.sourceLessonTag??"");
  if(!donor||e.status!=="expanded-native-candidate"||e.toneVerified!==false||e.humanVerified!==false||e.file!==expansion+".wav"||e.method!=="two-free-decodes+strict-ZIPA+dictionary-reference"||createHash("sha256").update(await readFile(join(base,"textbook-audio","hanyu","v"+donor[1],"l"+donor[2]+".mp3"))).digest("hex")!==e.sourceSha256)return new Response(null,{status:404});
  file=join(dir,e.file);const data=await readFile(file);
  if(data.length!==e.bytes||createHash("sha256").update(data).digest("hex")!==e.sha256)return new Response(null,{status:404});
  contentType="audio/wav";
 }else if(synthetic!==null){
  if(clip!==null||!(/^[a-f0-9]{64}$/).test(synthetic))return new Response(null,{status:404});
  const base=join(process.cwd(),"..","_private-curriculum");
  const inv=JSON.parse(await readFile(join(base,"v73-library","v"+volume+"-"+lesson+".json"),"utf8"));
  if(inv.lessonKey!=="hanyu/v"+volume+"/"+lesson||createHash("sha256").update(await readFile(file)).digest("hex")!==inv.sourceSha256||!Object.values(inv.synthetic??{}).some((x:unknown)=>!!x&&typeof x==="object"&&"key" in x&&x.key===synthetic))return new Response(null,{status:404});
  const dir=join(base,"v73-synthetic"),m=JSON.parse(await readFile(join(dir,"manifest.json"),"utf8")),e=m.items[synthetic];
  if(!e||e.status!=="synthetic-candidate"||(e.asrCheck?.exact!==true&&!(e.carrierCheck?.passed===true&&e.carrierCheck?.fullPhraseExact===true&&e.carrierCheck?.cutPhoneEvidence===true&&e.carrierCheck?.pitchScreenPassed===true&&e.carrierCheck?.toneVerified===false))||e.file!==synthetic+".wav")return new Response(null,{status:404});
  file=join(dir,e.file);const data=await readFile(file);
  if(data.length!==e.bytes||createHash("sha256").update(data).digest("hex")!==e.sha256)return new Response(null,{status:404});
  contentType="audio/wav";
 }else if(clip!==null){
  if(!/^b[0-9]+-i[0-9]+$/.test(clip))return new Response(null,{status:404});
  const dir=join(process.cwd(),"..","_private-curriculum","v7-candidate-clips","v"+volume+"-"+lesson);
  const m=JSON.parse(await readFile(join(dir,"manifest.json"),"utf8"));
  const e=m.items[clip];
  if(m.lessonKey!=="hanyu/v"+volume+"/"+lesson||!e||e.status!=="asr-candidate"||e.file!==clip+".wav"||createHash("sha256").update(await readFile(file)).digest("hex")!==m.sourceSha256)return new Response(null,{status:404});
  file=join(dir,e.file);const data=await readFile(file);
  if(data.length!==e.bytes||createHash("sha256").update(data).digest("hex")!==e.sha256)return new Response(null,{status:404});
  contentType="audio/wav";
 }
 const s=await stat(file);if(!s.isFile()||!s.size)return new Response(null,{status:404});
 const size=s.size;let start=0,end=size-1,status=200;
 const headers=new Headers({"Cache-Control":"private, no-store","Cross-Origin-Resource-Policy":"same-origin","X-Content-Type-Options":"nosniff","Content-Type":contentType,"Accept-Ranges":"bytes"});
 const range=request.headers.get("range");
 if(range){const m=/^bytes=(\d*)-(\d*)$/.exec(range);const invalid=()=>new Response(null,{status:416,headers:{"Content-Range":"bytes */"+size}});
 if(!m||!m[1]&&!m[2])return invalid();
 if(!m[1]){const suffix=Number(m[2]);if(!Number.isSafeInteger(suffix)||suffix<=0)return invalid();start=Math.max(0,size-suffix);}
 else{start=Number(m[1]);if(m[2])end=Math.min(Number(m[2]),end);}
 if(!Number.isSafeInteger(start)||!Number.isSafeInteger(end)||start>=size||end<start)return invalid();
 status=206;headers.set("Content-Range",`bytes ${start}-${end}/${size}`);}
 headers.set("Content-Length",String(end-start+1));
 return new Response(Readable.toWeb(createReadStream(file,{start,end})) as ReadableStream<Uint8Array>,{status,headers});
 }catch{return new Response(null,{status:404});}
}
