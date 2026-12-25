import { createReadStream } from "node:fs";
import { readFile,stat } from "node:fs/promises";
import { join } from "node:path";
import { Readable } from "node:stream";
import { findPractice } from "@/core/curriculum/book-one-practice";

function allowed(request:Request){
 return process.env.NODE_ENV==="development"&&["127.0.0.1","localhost"].includes(new URL(request.url).hostname)&&/^(localhost|127\.0\.0\.1)(:\d+)?$/i.test(request.headers.get("host")??"")&&request.headers.get("sec-fetch-site")!=="cross-site"&&(request.headers.get("x-forwarded-for")??"127.0.0.1").split(",").every(ip=>["127.0.0.1","::1","::ffff:127.0.0.1"].includes(ip.trim()));
}
export async function GET(request:Request,{params}:{params:Promise<{lesson:string}>}){
 if(!allowed(request))return new Response(null,{status:404});
 const {lesson}=await params;
 if(!/^l(?:[2-9]|1[0-5])$/.test(lesson))return new Response(null,{status:404});
 const data=findPractice(Number(lesson.slice(1)));if(!data)return new Response(null,{status:404});
 const dir=join(process.cwd(),"..","_private-curriculum","textbook-audio","hanyu","v1",lesson+"-segments");
 try{
  const manifest=JSON.parse(await readFile(join(dir,"manifest.json"),"utf8")) as Record<string,{hanzi:string;status:string}>;
  const valid=Object.keys(manifest).filter(id=>/^w-\d+$/.test(id)&&data.words[Number(id.slice(2))]?.[0]===manifest[id].hanzi&&manifest[id].status==="asr-exact");
  const clip=new URL(request.url).searchParams.get("clip");
  const headers=new Headers({"Cache-Control":"private, no-store","Cross-Origin-Resource-Policy":"same-origin","X-Content-Type-Options":"nosniff"});
  if(!clip)return Response.json(valid,{headers});
  if(!valid.includes(clip))return new Response(null,{status:404});
  const path=join(dir,clip+".mp3");const file=await stat(path);
  if(!file.isFile()||file.size<=0)return new Response(null,{status:404});
  const size=file.size;let start=0,end=size-1,status=200;const range=request.headers.get("range");
  if(range){const m=/^bytes=(\d+)-(\d*)$/.exec(range);if(!m)return new Response(null,{status:416,headers:{"Content-Range":`bytes */${size}`}});start=Number(m[1]);end=m[2]?Math.min(Number(m[2]),end):end;if(!Number.isSafeInteger(start)||!Number.isSafeInteger(end)||start>=size||end<start)return new Response(null,{status:416,headers:{"Content-Range":`bytes */${size}`}});status=206;headers.set("Content-Range",`bytes ${start}-${end}/${size}`);}
  headers.set("Content-Type","audio/mpeg");headers.set("Accept-Ranges","bytes");headers.set("Content-Length",String(end-start+1));
  return new Response(Readable.toWeb(createReadStream(path,{start,end})) as ReadableStream<Uint8Array>,{status,headers});
 }catch{return new Response(null,{status:404});}
}
