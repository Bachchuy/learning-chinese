"use client";
import {useEffect,useRef,useState,useSyncExternalStore} from "react";
import {validateAlignment,type Candidate} from "@/core/curriculum/alignment-candidate";
import {relativePitch,signalQuality,type PitchTrace} from "@/core/curriculum/pitch-analysis";
import {phoneticTarget,summarizeSyllable} from "@/core/curriculum/phonetic-analysis";
import {useAlignmentSession} from "./AlignmentSessionProvider";
import {analyzePitchOffThread} from "@/core/curriculum/pitch-client";
import {encodeWav} from "@/core/curriculum/pcm";
const idle=()=>"idle" as const;
const noop=()=>()=>{};
export function SyllableAlignment({samples,rate,target}:{samples:Float32Array;rate:number;target:string}){
 const [result,setResult]=useState<Candidate|null>(null),[status,setStatus]=useState(""),[busy,setBusy]=useState(false),[selected,setSelected]=useState(0),[segment,setSegment]=useState("");
 const session=useAlignmentSession(),abort=useRef<AbortController|null>(null),url=useRef("");
 const modelState=useSyncExternalStore(session?.subscribe??noop,session?.getSnapshot??idle,idle);
 const [pitch,setPitch]=useState<PitchTrace|null>(null);
 useEffect(()=>()=>{if(abort.current){abort.current.abort();session?.dispose();}if(url.current)URL.revokeObjectURL(url.current);},[session]);
 function stop(){abort.current?.abort();abort.current=null;session?.dispose();setBusy(false);setStatus("Đã hủy phân tích.");}
 async function run(){
  if(busy||!session)return;if(url.current)URL.revokeObjectURL(url.current);url.current="";setSegment("");setResult(null);setPitch(null);setStatus("");const q=signalQuality(samples,rate);
  if(q.issues.length){setStatus("Bản thu chưa đạt kiểm tra tín hiệu. Hãy thu lại.");return;}
  if(!["localhost","127.0.0.1"].includes(location.hostname)){setStatus("Bộ căn chỉnh hiện chỉ dành cho nghiên cứu trên máy local.");return;}
  const c=new AbortController();abort.current=c;setBusy(true);setStatus("Đang căn chỉnh âm tiết…");
  try{const raw=await session.align(samples,rate,target);if(c.signal.aborted)return;const valid=validateAlignment(raw,target,samples.length/rate);setResult(valid);setSelected(0);setStatus("Đã căn chỉnh. Đang phân tích cao độ…");
   try{const trace=await analyzePitchOffThread(samples,rate,c.signal);if(!c.signal.aborted){setPitch(trace);setStatus("Đã có ranh giới ứng viên; chưa xác minh nội dung.");}}catch{if(!c.signal.aborted)setStatus("Đã căn chỉnh; chưa phân tích được cao độ.");}
  }catch(e){if(!c.signal.aborted)setStatus(e instanceof Error?e.message:"Không tạo được căn chỉnh hợp lệ.");}
  finally{if(abort.current===c){abort.current=null;setBusy(false);}}
 }
 function choose(i:number){if(!result)return;setSelected(i);const w=result.words[i];if(url.current)URL.revokeObjectURL(url.current);url.current=URL.createObjectURL(new Blob([encodeWav(samples.slice(Math.floor(w.start*rate),Math.ceil(w.end*rate)),rate)],{type:"audio/wav"}));setSegment(url.current);}
 const trace=pitch?relativePitch(pitch):[];const word=result?.words[selected];const expected=phoneticTarget(target)?.[selected];const summary=pitch&&word?summarizeSyllable(pitch,word):null;
 return <section className="space-y-3 rounded-xl border border-violet-200 bg-white p-4"><h3 className="font-semibold text-violet-900">Căn chỉnh âm tiết · nghiên cứu local</h3><p className="text-sm text-slate-600">Tái sử dụng mô hình trong phiên luyện; lần đầu cần nạp khoảng 51 MB từ máy local. Không lưu hoặc gửi bản thu. Chỉ dùng khi đã đọc đúng câu mẫu; chưa có kiểm tra nội dung độc lập trong trình duyệt.</p><button className="min-h-11 rounded-xl bg-violet-100 px-4 text-sm font-semibold text-violet-900 disabled:opacity-50" disabled={busy||!session||modelState==="loading"||modelState==="working"} onClick={run}>{busy?"Đang phân tích…":modelState==="loading"?"Đang chuẩn bị mô hình…":"Căn chỉnh từng âm tiết"}</button>{busy&&<button className="min-h-11 px-3 text-sm" onClick={stop}>Hủy</button>}{status&&<p role="status" className="text-sm">{status}</p>}
 {result&&<><p className="text-xs text-slate-600">Suy luận {Math.round(result.elapsedMs)} ms · tổng {Math.round(result.totalMs)} ms</p><div className="flex flex-wrap gap-2">{result.words.map((w,i)=><button key={i} aria-pressed={selected===i} onClick={()=>choose(i)} className="min-h-12 rounded-xl border border-violet-200 bg-violet-50 px-3 text-violet-900"><span className="hanzi block text-xl">{w.text}</span><span className="text-xs">{w.start.toFixed(2)}–{w.end.toFixed(2)} s</span></button>)}</div>{segment&&<audio controls src={segment} className="w-full"/>}
 <svg viewBox="0 0 320 120" role="img" aria-label="F0 và ranh giới âm tiết ứng viên" className="w-full">{result.words.map((w,i)=><g key={i}><rect x={10+300*w.start/result.duration} width={300*(w.end-w.start)/result.duration} y="10" height="100" fill={selected===i?"#E9D5FF":"#F1F5F9"}/><text x={10+150*(w.start+w.end)/result.duration} y="22" fontSize="12" textAnchor="middle" fill="#475569">{w.text}</text></g>)}{trace.slice(1).map((p,i)=>{const a=trace[i];return a.value===null||p.value===null||Math.abs(a.value)>12||Math.abs(p.value)>12?null:<path key={i} d={`M${10+300*a.time/result.duration} ${66-a.value*3.5} L${10+300*p.time/result.duration} ${66-p.value*3.5}`} stroke="#7E22CE" strokeDasharray={pitch&&(pitch.points[i].confidence<.8||pitch.points[i+1].confidence<.8)?"2 2":undefined} opacity={pitch&&(pitch.points[i].confidence<.8||pitch.points[i+1].confidence<.8)?.45:1} fill="none" strokeWidth="1.5"/>;})}</svg>{expected&&word&&<div className="space-y-2 rounded-xl bg-violet-50 p-3"><p className="font-semibold text-violet-900">{expected.hanzi} · {expected.pinyin} · {expected.initial||"∅"} + {expected.final}</p><p className="text-sm">Thanh mục tiêu: {expected.lexical}{expected.lexical!==expected.surface?" → "+expected.surface:""}</p><p className="text-xs">{expected.note}</p>{summary&&<><p className="text-sm">F0 trung vị: {summary.medianHz===null?"Chưa đủ dữ liệu":Math.round(summary.medianHz)+" Hz"}</p><p className="text-xs">Khung có tuần hoàn mạnh: {summary.strong}/{summary.frames} · Biến thiên đầu–cuối: {summary.deltaSt===null?"Chưa đủ dữ liệu":summary.deltaSt.toFixed(1)+" bán âm"}</p><p className="text-xs text-slate-600">Thông số đo có điều kiện theo ranh giới ứng viên, không phải kết luận đúng/sai thanh điệu.</p></>}</div>}{word&&<p className="text-xs text-slate-600">Nhãn âm vị ép khớp (không phải âm đã nhận dạng): {result.phones.filter(p=>p.start<word.end&&p.end>word.start).map(p=>p.text).join(" · ")}</p>}<p className="text-xs text-slate-600">Ranh giới do mô hình ép khớp, không phải xác nhận phát âm đúng. Không chấm điểm.</p></>}
 </section>;
}
