"use client";
import {useState} from "react";
import {estimatePitch,relativePitch,type PitchTrace} from "@/core/curriculum/speaking-studio";
export function PitchPanel({recording,reference}:{recording:string;reference?:string}){
 const [data,setData]=useState<{user:PitchTrace;sample?:PitchTrace}|null>(null),[status,setStatus]=useState(""),[busy,setBusy]=useState(false);
 async function analyze(){
  setBusy(true);setStatus("");setData(null);
  let ctx:AudioContext|undefined;
  try{ctx=new AudioContext();const decode=async(url:string)=>{const r=await fetch(url);if(!r.ok)throw Error("Audio unavailable");const a=await ctx!.decodeAudioData(await r.arrayBuffer());return estimatePitch(a.getChannelData(0),a.sampleRate);};
   const user=await decode(recording);let sample:PitchTrace|undefined;if(reference)try{sample=await decode(reference);}catch{}
   setData({user,sample});if(!user.median||user.voiced<.2)setStatus("Chưa đủ đoạn hữu thanh rõ. Thử đọc một âm tiết trong môi trường yên tĩnh.");else if(!sample?.median)setStatus("Chưa có đường cao độ mẫu đủ rõ.");
  }catch{setStatus("Không phân tích được định dạng âm thanh này.");}finally{if(ctx)await ctx.close().catch(()=>{});setBusy(false);}
 }
 function graph(t:PitchTrace,color:string,label:string){
  const points=relativePitch(t);const lines:string[]=[];let path="";
  for(const p of points){if(p.value===null||!t.duration||Math.abs(p.value)>12){if(path)lines.push(path);path="";continue;}const x=36+p.time/t.duration*276,y=75-p.value*4.5;path+=(path?" L":"M")+x.toFixed(1)+" "+y.toFixed(1);}
  if(path)lines.push(path);
  return <div className="space-y-1"><p className="text-sm font-semibold" style={{color}}>{label}</p>{!t.median||t.voiced<.2?<p className="text-xs text-slate-600">Không đủ dữ liệu đáng tin cậy.</p>:<svg viewBox="0 0 330 150" role="img" aria-label={label+" – cao độ tương đối theo thời gian"} className="w-full max-w-lg"><path d="M36 21H312 M36 75H312 M36 129H312" stroke="#CBD5E1" fill="none" strokeDasharray="4 4"/><g fill="#475569" fontSize="10"><text x="0" y="24">+12</text><text x="15" y="78">0</text><text x="1" y="132">−12</text><text x="36" y="145">0 s</text><text x="312" y="145" textAnchor="end">{t.duration.toFixed(2)} s</text></g>{lines.map((d,i)=><path key={i} d={d} stroke={color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" fill="none"/>)}</svg>}</div>;
 }
 return <div className="space-y-3 rounded-xl border border-violet-200 bg-white p-3"><button disabled={busy} className="min-h-11 rounded-xl bg-violet-100 px-4 text-sm font-semibold text-violet-900 disabled:opacity-50" onClick={analyze}>{busy?"Đang phân tích…":"Xem đường cao độ"}</button>{status&&<p role="status" className="text-sm text-slate-700">{status}</p>}{data&&<>{data.sample&&graph(data.sample,"#1D4ED8","Bản thu mẫu")}{graph(data.user,"#7E22CE","Giọng của bạn")}</>}<p className="text-xs leading-5 text-slate-600">Thử nghiệm F0 cục bộ, tối đa 8 giây. Trục đứng: bán âm so với trung vị của từng bản thu; khoảng trống là đoạn không xác định được cao độ. Không căn chỉnh âm tiết, không chấm điểm thanh điệu hoặc phát âm.</p></div>;
}
