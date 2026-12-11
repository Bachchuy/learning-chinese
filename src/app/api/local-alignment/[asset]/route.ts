import {createReadStream} from "node:fs";
import {stat} from "node:fs/promises";
import {join} from "node:path";
import {Readable} from "node:stream";
const assets:Record<string,string>={"sherpa-onnx-wasm-main-fa.js":"application/javascript","sherpa-onnx-forced-aligner.js":"application/javascript","sherpa-onnx-wasm-main-fa.wasm":"application/wasm","sherpa-onnx-wasm-main-fa.data":"application/octet-stream"};
export async function GET(request:Request,{params}:{params:Promise<{asset:string}>}){
 const {asset}=await params;const url=new URL(request.url);
 if(process.env.NODE_ENV!=="development"||!["127.0.0.1","localhost"].includes(url.hostname)||!/^(localhost|127\.0\.0\.1)(:\d+)?$/i.test(request.headers.get("host")??"")||request.headers.get("sec-fetch-site")==="cross-site"||!(request.headers.get("x-forwarded-for")??"127.0.0.1").split(",").every(ip=>["127.0.0.1","::1","::ffff:127.0.0.1"].includes(ip.trim()))||!Object.hasOwn(assets,asset))return new Response(null,{status:404});
 try{const path=join(process.cwd(),"..","_private-curriculum","sherpa-onnx-react-fa-zh-aishell3-pinyin","sherpa",asset);const f=await stat(path);if(!f.isFile())return new Response(null,{status:404});
 return new Response(Readable.toWeb(createReadStream(path)) as ReadableStream<Uint8Array>,{headers:{"Content-Type":assets[asset],"Content-Length":String(f.size),"Cache-Control":"private, no-store","Cross-Origin-Resource-Policy":"same-origin","X-Content-Type-Options":"nosniff"}});}catch{return new Response(null,{status:404});}
}
