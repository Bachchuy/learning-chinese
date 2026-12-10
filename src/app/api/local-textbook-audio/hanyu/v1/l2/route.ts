import { createReadStream } from "node:fs";
import { readFile,stat } from "node:fs/promises";
import { join } from "node:path";
import { Readable } from "node:stream";
import { lessonTwoWords, nasalFinals, nasalRows } from "@/core/curriculum/lesson-two";

function allowed(request:Request){
 return process.env.NODE_ENV==="development"&&["127.0.0.1","localhost"].includes(new URL(request.url).hostname)&&/^(localhost|127\.0\.0\.1)(:\d+)?$/i.test(request.headers.get("host")??"")&&request.headers.get("sec-fetch-site")!=="cross-site"&&(request.headers.get("x-forwarded-for")??"127.0.0.1").split(",").every(ip=>["127.0.0.1","::1","::ffff:127.0.0.1"].includes(ip.trim()));
}
const keys=new Set(["reading","words","finals","combinations",...Array.from({length:4},(_,i)=>"line-"+i),...lessonTwoWords.map((_,i)=>"word-"+i),...nasalFinals.map(x=>"final-"+x),...nasalRows.flatMap(([initial,values])=>["row-"+initial,...values.split(" ").map(s=>"syllable-"+s)]),...["tones","neutral","half","contrast"].map(x=>"exercise-"+x),...Object.entries({tones:40,neutral:16,half:12,contrast:12}).flatMap(([id,n])=>Array.from({length:n},(_,i)=>"drill-"+id+"-"+i))]);
async function serve(request:Request,head=false){
 if(!allowed(request))return new Response(null,{status:404});
 const root=join(process.cwd(),"..","_private-curriculum","textbook-audio","hanyu","v1");
 const dir=join(root,"l2-full-segments");
 const url=new URL(request.url),clip=url.searchParams.get("clip"),page=url.searchParams.get("page");
 const headers=new Headers({"Cache-Control":"private, no-store","Cross-Origin-Resource-Policy":"same-origin","X-Content-Type-Options":"nosniff"});
 try{
  if(url.searchParams.get("content")==="exercises"&&clip===null&&page===null){const data=JSON.parse(await readFile(join(root,"l2-exercises.json"),"utf8"));return Response.json(data,{headers});}
  let path:string;
  if(page!==null){
   if(!/^(13|14|15|16|17|18)$/.test(page)||clip!==null)return new Response(null,{status:404});
   path=join(root,"l2-pages","p"+page+".jpg");headers.set("Content-Type","image/jpeg");
  }else{
   const manifest=JSON.parse(await readFile(join(dir,"manifest.json"),"utf8")) as Record<string,{start:number;end:number}>;
   const valid=Object.keys(manifest).filter(k=>keys.has(k)&&manifest[k].end>manifest[k].start);
   if(clip===null)return Response.json(valid,{headers});
   if(!valid.includes(clip))return new Response(null,{status:404});
   path=join(dir,clip+".mp3");headers.set("Content-Type","audio/mpeg");
  }
  const file=await stat(path);if(!file.isFile()||file.size<=0)return new Response(null,{status:404});
  const size=file.size;let start=0,end=size-1,status=200;const range=request.headers.get("range");
  headers.set("Accept-Ranges","bytes");
  if(range&&!head){const m=/^bytes=(\d+)-(\d*)$/.exec(range);if(!m)return new Response(null,{status:416,headers:{"Content-Range":`bytes */${size}`}});start=Number(m[1]);end=m[2]?Math.min(Number(m[2]),end):end;if(!Number.isSafeInteger(start)||!Number.isSafeInteger(end)||start>=size||end<start)return new Response(null,{status:416,headers:{"Content-Range":`bytes */${size}`}});status=206;headers.set("Content-Range",`bytes ${start}-${end}/${size}`);}
  headers.set("Content-Length",String(end-start+1));
  return new Response(head?null:Readable.toWeb(createReadStream(path,{start,end})) as ReadableStream<Uint8Array>,{status,headers});
 }catch{return new Response(null,{status:404});}
}
export async function GET(request:Request){return serve(request);}
export async function HEAD(request:Request){return serve(request,true);}
