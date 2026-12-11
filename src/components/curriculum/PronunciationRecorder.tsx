"use client";
import {useEffect,useRef,useState} from "react";
import {Mic,Square,Trash2} from "lucide-react";
import {encodeWav,waveform} from "@/core/curriculum/pcm";
import {signalQuality} from "@/core/curriculum/pitch-analysis";
import {PitchPanel} from "./PitchPanel";
import {SyllableAlignment} from "./SyllableAlignment";
type Take={samples:Float32Array;rate:number;url:string;info:string};
type Session={ctx:AudioContext;stream?:MediaStream;node?:AudioWorkletNode;source?:MediaStreamAudioSourceNode;timer?:ReturnType<typeof setTimeout>};
function release(s:Session){
 if(s.timer)clearTimeout(s.timer);s.stream?.getTracks().forEach(t=>t.stop());
 if(s.node){s.node.port.onmessage=null;s.node.disconnect();s.node.port.close();}
 s.source?.disconnect();void s.ctx.close().catch(()=>{});
}
const btn="inline-flex min-h-12 items-center gap-2 rounded-xl border border-violet-200 bg-white px-4 text-sm font-semibold text-violet-900 focus-visible:outline-2 disabled:opacity-50";
export function PronunciationRecorder({reference,onReview,onBeforeCapture,target}:{reference:string;onReview:()=>void;onBeforeCapture?:()=>void;target?:string}){
 const [status,setStatus]=useState<"idle"|"request"|"recording"|"stopping"|"ready"|"error">("idle"),[message,setMessage]=useState(""),[take,setTake]=useState<Take|null>(null),[listened,setListened]=useState(false);
 const current=useRef<Session|null>(null),live=useRef(false),object=useRef("");
 function clear(){if(object.current)URL.revokeObjectURL(object.current);object.current="";setTake(null);setListened(false);}
 useEffect(()=>{live.current=true;return()=>{live.current=false;const s=current.current;current.current=null;if(s)release(s);if(object.current)URL.revokeObjectURL(object.current);};},[]);
 function fail(s:Session,msg:string){if(current.current!==s)return;current.current=null;release(s);if(live.current){setMessage(msg);setStatus("error");}}
 function stop(){const s=current.current;if(!s?.node)return;setStatus("stopping");s.node.port.postMessage("stop");if(s.timer)clearTimeout(s.timer);s.timer=setTimeout(()=>fail(s,"Không nhận được dữ liệu PCM. Hãy thu lại."),2000);}
 async function start(){
  if(current.current)return;onBeforeCapture?.();clear();setStatus("request");setMessage("");
  let s:Session|undefined;
  try{
   if(!navigator.mediaDevices?.getUserMedia||typeof AudioWorkletNode==="undefined")throw Error("unsupported");
   s={ctx:new AudioContext()};current.current=s;
   // Resume within the direct user interaction.
   await s.ctx.resume();if(current.current!==s)return;
   const stream=await navigator.mediaDevices.getUserMedia({audio:{channelCount:{ideal:1},sampleRate:{ideal:48000},autoGainControl:{ideal:false},noiseSuppression:{ideal:false},echoCancellation:{ideal:false}}});
   if(current.current!==s||!live.current){stream.getTracks().forEach(t=>t.stop());return;}
   s.stream=stream;
   await s.ctx.audioWorklet.addModule("/audio/pcm-capture.worklet.js");
   if(current.current!==s||!live.current)return;
   const session=s,settings=stream.getAudioTracks()[0]?.getSettings();
   const info=["PCM mono "+s.ctx.sampleRate+" Hz",settings?.autoGainControl===false?"AGC tắt":"AGC chưa xác nhận tắt",settings?.noiseSuppression===false?"khử nhiễu tắt":"khử nhiễu chưa xác nhận tắt",settings?.echoCancellation===false?"khử vọng tắt":"khử vọng chưa xác nhận tắt"].join(" · ");
   const node=new AudioWorkletNode(s.ctx,"nunepaho-pcm-capture",{numberOfInputs:1,numberOfOutputs:1,outputChannelCount:[1],channelCount:1,channelCountMode:"explicit",processorOptions:{seconds:8}});
   s.node=node;s.source=s.ctx.createMediaStreamSource(stream);
   node.onprocessorerror=()=>fail(session,"Bộ thu PCM gặp lỗi. Hãy thu lại.");
   node.port.onmessage=e=>{
    if(current.current!==session||!live.current)return;
    const {samples,rate}=e.data as {samples:Float32Array;rate:number};
    try{if(!(samples instanceof Float32Array)||samples.length===0)throw Error("empty");const wav=encodeWav(samples,rate);const url=URL.createObjectURL(new Blob([wav],{type:"audio/wav"}));object.current=url;current.current=null;release(session);setTake({samples,rate,url,info});setStatus("ready");}catch{fail(session,"Bản thu PCM không hợp lệ. Hãy thu lại.");}
   };
   stream.getAudioTracks().forEach(t=>t.addEventListener("ended",()=>fail(session,"Microphone đã ngắt kết nối."),{once:true}));
   s.source.connect(node);node.connect(s.ctx.destination);setStatus("recording");
   s.timer=setTimeout(()=>fail(session,"Bộ thu chưa trả dữ liệu. Hãy thử lại."),12000);
  }catch{if(s&&current.current===s)fail(s,"Không mở được bộ thu PCM. Kiểm tra microphone và trình duyệt HTTPS.");else if(!s&&live.current){setStatus("error");setMessage("Trình duyệt chưa hỗ trợ thu PCM. Có thể luyện hội thoại thông thường.");}}
 }
 const quality=take?signalQuality(take.samples,take.rate):null;
 return <div className="space-y-3 rounded-2xl border border-violet-200 bg-violet-50 p-4"><div><p className="font-semibold text-violet-900">Thu âm phân tích · PCM</p><p className="text-xs leading-5 text-slate-700">Tối đa 8 giây, không nén lossy. Chỉ xử lý trên thiết bị, không lưu bản thu sau khi rời màn hình.</p></div>
 {status==="recording"?<button className={btn} onClick={stop}><Square className="size-4"/> Dừng thu âm</button>:<button className={btn} disabled={status==="request"||status==="stopping"} onClick={start}><Mic className="size-4"/>{status==="request"?"Đang xin quyền…":status==="stopping"?"Đang hoàn tất…":"Bắt đầu thu âm"}</button>}
 {status==="recording"&&<p role="status" className="text-sm text-violet-900">Đang thu âm…</p>}{message&&<p role="alert" className="text-sm">{message}</p>}
 {take&&quality&&<><p className="text-xs text-slate-700">{take.info}</p><p className="text-xs text-slate-700">Tín hiệu phân tích Float32; WAV PCM16 dùng để nghe lại. Sample rate là tốc độ xử lý của AudioContext, không chứng nhận tốc độ phần cứng.</p><svg viewBox="0 0 240 80" role="img" aria-label="Dạng sóng bản thu PCM" className="w-full rounded-lg bg-white"><path d="M0 40H240" stroke="#CBD5E1"/>{waveform(take.samples).map((p,i)=><path key={i} d={`M${i*2} ${40-p.high*38} V${40-p.low*38}`} stroke="#7E22CE"/>)}</svg><p className="text-xs text-slate-700">{quality.duration.toFixed(2)} giây · RMS {quality.rmsDb.toFixed(1)} dBFS · clipping {(quality.clippedFraction*100).toFixed(2)}%</p>{quality.issues.length>0&&<p role="alert" className="text-sm text-amber-900">Bản thu chưa đạt kiểm tra tín hiệu: {quality.issues.map(i=>({short:"quá ngắn",quiet:"quá nhỏ",clipped:"vỡ âm",invalid:"không hợp lệ"}[i])).join(", ")}. Hãy thử lại.</p>}
 <audio controls src={take.url} className="w-full" onEnded={()=>setListened(true)}/><div className="flex flex-wrap gap-2"><button className={btn} disabled={!listened} onClick={onReview}>Đã nghe lại và tự đối chiếu</button><button className={btn} onClick={()=>{clear();setStatus("idle");}}><Trash2 className="size-4"/>Xóa bản thu</button></div><PitchPanel key={take.url} recording={take.url} reference={reference} pcm={take}/>{process.env.NODE_ENV==="development"&&target&&<SyllableAlignment key={take.url} samples={take.samples} rate={take.rate} target={target}/>}</>}
 </div>;
}
