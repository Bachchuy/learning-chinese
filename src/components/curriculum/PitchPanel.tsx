"use client";
import {useEffect,useRef,useState} from "react";
import {relativePitch,type PitchTrace} from "@/core/curriculum/speaking-studio";
import {analyzePitchOffThread} from "@/core/curriculum/pitch-client";
export function PitchPanel({recording,reference,pcm}:{recording:string;reference?:string;pcm?:{samples:Float32Array;rate:number}}){
 const [data,setData]=useState<{user:PitchTrace;sample?:PitchTrace}|null>(null),[status,setStatus]=useState(""),[busy,setBusy]=useState(false),[absolute,setAbsolute]=useState(false);
 const active=useRef<AbortController|null>(null);
 useEffect(()=>()=>active.current?.abort(),[]);
 async function analyze(){
  const c=new AbortController();active.current=c;
  setBusy(true);setStatus("");setData(null);
  let ctx:AudioContext|undefined;
  try{ctx=new AudioContext();const decode=async(url:string)=>{const r=await fetch(url,{signal:c.signal});if(!r.ok)throw Error("Audio unavailable");const a=await ctx!.decodeAudioData(await r.arrayBuffer());return analyzePitchOffThread(a.getChannelData(0),a.sampleRate,c.signal);};
   const user=pcm?await analyzePitchOffThread(pcm.samples,pcm.rate,c.signal):await decode(recording);let sample:PitchTrace|undefined;if(reference)try{sample=await decode(reference);}catch{}
   if(c.signal.aborted)return;setData({user,sample});if(user.quality.issues.includes("clipped"))setStatus("Bản thu có dấu hiệu vỡ âm. Giảm âm lượng hoặc lùi xa microphone rồi thu lại.");else if(user.quality.issues.length||!user.median||user.voiced<.2)setStatus("Chưa đủ đoạn hữu thanh rõ. Thử đọc một âm tiết trong môi trường yên tĩnh.");else if(!sample?.median)setStatus("Chưa có đường cao độ mẫu đủ rõ.");
  }catch{if(!c.signal.aborted)setStatus("Không phân tích được âm thanh.");}finally{if(ctx)await ctx.close().catch(()=>{});if(active.current===c){active.current=null;setBusy(false);}}
 }
 function graph(t:PitchTrace,color:string,label:string){
  const points=absolute?t.points.map(p=>({time:p.time,value:p.hz})):relativePitch(t);
  const lines:{d:string;weak:boolean}[]=[];let previous:{x:number;y:number;weak:boolean}|null=null;
  const weakCount=t.points.filter(p=>p.hz!==null&&p.confidence<.8).length;
  for(let i=0;i<points.length;i++){const p=points[i];if(p.value===null||!t.duration||(absolute?p.value<55||p.value>650:Math.abs(p.value)>12)){previous=null;continue;}const x=36+p.time/t.duration*276,y=absolute?129-(p.value-55)/595*108:75-p.value*4.5,weak=t.points[i].confidence<.8;
   if(previous)lines.push({d:`M${previous.x.toFixed(1)} ${previous.y.toFixed(1)} L${x.toFixed(1)} ${y.toFixed(1)}`,weak:previous.weak||weak});
   previous={x,y,weak};
  }
  return <div className="space-y-1"><p className="text-sm font-semibold" style={{color}}>{label}</p><p className="text-xs text-slate-600">F0 trung vị: {t.median?Math.round(t.median)+" Hz":"—"} · Đoạn hữu thanh: {Math.round(t.voiced*100)}% · {weakCount} khung có độ tuần hoàn yếu · RMS {t.quality.rmsDb.toFixed(1)} dBFS · clipping {(t.quality.clippedFraction*100).toFixed(2)}%</p>{t.quality.issues.length||!t.median||t.voiced<.2?<p className="text-xs text-slate-600">Không đủ dữ liệu đáng tin cậy.</p>:<svg viewBox="0 0 330 150" role="img" aria-label={label+" – cao độ theo thời gian"} className="w-full max-w-lg"><path d="M36 21H312 M36 75H312 M36 129H312" stroke="#CBD5E1" fill="none" strokeDasharray="4 4"/><g fill="#475569" fontSize="10"><text x="0" y="24">{absolute?"650":"+12"}</text><text x="15" y="78">{absolute?"353":"0"}</text><text x="1" y="132">{absolute?"55":"−12"}</text><text x="36" y="145">0 s</text><text x="312" y="145" textAnchor="end">{t.duration.toFixed(2)} s</text></g>{lines.map((line,i)=><path key={i} d={line.d} stroke={color} strokeWidth="2.5" strokeDasharray={line.weak?"2 2":undefined} opacity={line.weak?.45:1} strokeLinecap="round" strokeLinejoin="round" fill="none"/>)}</svg>}</div>;
 }
 return <div className="space-y-3 rounded-xl border border-violet-200 bg-white p-3"><button disabled={busy} className="min-h-11 rounded-xl bg-violet-100 px-4 text-sm font-semibold text-violet-900 disabled:opacity-50" onClick={analyze}>{busy?"Đang phân tích…":"Xem đường cao độ"}</button>{busy&&<button className="min-h-11 px-3 text-sm" onClick={()=>{active.current?.abort();active.current=null;setBusy(false);setStatus("Đã hủy phân tích.");}}>Hủy phân tích</button>}{status&&<p role="status" className="text-sm text-slate-700">{status}</p>}{data&&<><button className="min-h-11 rounded-xl border border-slate-300 px-3 text-sm" onClick={()=>setAbsolute(v=>!v)}>{absolute?"Xem bán âm tương đối":"Xem F0 tuyệt đối (Hz)"}</button>{data.sample&&graph(data.sample,"#1D4ED8","Bản thu mẫu")}{graph(data.user,"#7E22CE","Giọng của bạn")}</>}<p className="text-xs leading-5 text-slate-600">Thử nghiệm F0 cục bộ, tối đa 8 giây. Trục đứng: Hz tuyệt đối hoặc bán âm so với trung vị của từng bản thu; khoảng trống là đoạn không xác định được cao độ. Nét mờ đứt biểu thị độ tuần hoàn yếu (ngưỡng minh họa 0,8), không phải xác suất phát âm sai. Ước lượng F0 bằng tương quan chuẩn hóa và theo dõi nhiều ứng viên, không phải Praat; chưa hiệu chuẩn trên giọng người học. Không căn chỉnh âm tiết, không chấm điểm thanh điệu hoặc phát âm.</p></div>;
}
