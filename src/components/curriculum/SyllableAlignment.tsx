"use client";
import {useEffect,useMemo,useRef,useState} from "react";
import {validateAlignment,type Candidate} from "@/core/curriculum/alignment-candidate";
import {estimatePitch,relativePitch,signalQuality} from "@/core/curriculum/pitch-analysis";
import {encodeWav} from "@/core/curriculum/pcm";
export function SyllableAlignment({samples,rate,target}:{samples:Float32Array;rate:number;target:string}){
 const [result,setResult]=useState<Candidate|null>(null),[status,setStatus]=useState(""),[busy,setBusy]=useState(false),[selected,setSelected]=useState(0),[segment,setSegment]=useState("");
 const worker=useRef<Worker|null>(null),timer=useRef<ReturnType<typeof setTimeout>|null>(null),url=useRef("");
 useEffect(()=>()=>{worker.current?.terminate();if(timer.current)clearTimeout(timer.current);if(url.current)URL.revokeObjectURL(url.current);},[]);
 function stop(){worker.current?.terminate();worker.current=null;if(timer.current)clearTimeout(timer.current);setBusy(false);}
 function run(){
  if(busy)return;if(url.current)URL.revokeObjectURL(url.current);url.current="";setSegment("");setResult(null);setStatus("");const q=signalQuality(samples,rate);
  if(q.issues.length){setStatus("Bản thu chưa đạt kiểm tra tín hiệu. Hãy thu lại.");return;}
  if(!["localhost","127.0.0.1"].includes(location.hostname)){setStatus("Bộ căn chỉnh hiện chỉ dành cho nghiên cứu trên máy local.");return;}
  setBusy(true);const w=new Worker("/audio/local-alignment.worker.js");worker.current=w;
  timer.current=setTimeout(()=>{stop();setStatus("Quá thời gian nạp hoặc suy luận mô hình.");},90000);
  w.onmessage=e=>{try{setResult(validateAlignment(e.data,target,samples.length/rate));setSelected(0);setStatus("Đã có ranh giới ứng viên; chưa xác minh nội dung.");}catch{setStatus("Không tạo được căn chỉnh hợp lệ.");}finally{stop();}};
  w.onerror=()=>{stop();setStatus("Không mở được WASM hoặc mô hình local.");};
  const copy=samples.slice();w.postMessage({samples:copy,rate,target},[copy.buffer]);
 }
 function choose(i:number){if(!result)return;setSelected(i);const w=result.words[i];if(url.current)URL.revokeObjectURL(url.current);url.current=URL.createObjectURL(new Blob([encodeWav(samples.slice(Math.floor(w.start*rate),Math.ceil(w.end*rate)),rate)],{type:"audio/wav"}));setSegment(url.current);}
 const trace=useMemo(()=>result?relativePitch(estimatePitch(samples,rate)):[],[result,samples,rate]);const word=result?.words[selected];
 return <section className="space-y-3 rounded-xl border border-violet-200 bg-white p-4"><h3 className="font-semibold text-violet-900">Căn chỉnh âm tiết · nghiên cứu local</h3><p className="text-sm text-slate-600">Tải bộ mô hình WASM khoảng 51 MB từ máy local khi yêu cầu. Không lưu hoặc gửi bản thu. Chỉ dùng khi đã đọc đúng câu mẫu; chưa có kiểm tra nội dung độc lập trong trình duyệt.</p><button className="min-h-11 rounded-xl bg-violet-100 px-4 text-sm font-semibold text-violet-900 disabled:opacity-50" disabled={busy} onClick={run}>{busy?"Đang căn chỉnh…":"Căn chỉnh từng âm tiết"}</button>{busy&&<button className="min-h-11 px-3 text-sm" onClick={stop}>Hủy</button>}{status&&<p role="status" className="text-sm">{status}</p>}
 {result&&<><p className="text-xs text-slate-600">Suy luận {Math.round(result.elapsedMs)} ms · tổng {Math.round(result.totalMs)} ms</p><div className="flex flex-wrap gap-2">{result.words.map((w,i)=><button key={i} aria-pressed={selected===i} onClick={()=>choose(i)} className="min-h-12 rounded-xl border border-violet-200 bg-violet-50 px-3 text-violet-900"><span className="hanzi block text-xl">{w.text}</span><span className="text-xs">{w.start.toFixed(2)}–{w.end.toFixed(2)} s</span></button>)}</div>{segment&&<audio controls src={segment} className="w-full"/>}
 <svg viewBox="0 0 320 120" role="img" aria-label="F0 và ranh giới âm tiết ứng viên" className="w-full">{result.words.map((w,i)=><g key={i}><rect x={10+300*w.start/result.duration} width={300*(w.end-w.start)/result.duration} y="10" height="100" fill={selected===i?"#E9D5FF":"#F1F5F9"}/><text x={10+150*(w.start+w.end)/result.duration} y="22" fontSize="12" textAnchor="middle" fill="#475569">{w.text}</text></g>)}{trace.slice(1).map((p,i)=>{const a=trace[i];return a.value===null||p.value===null||Math.abs(a.value)>12||Math.abs(p.value)>12?null:<path key={i} d={`M${10+300*a.time/result.duration} ${66-a.value*3.5} L${10+300*p.time/result.duration} ${66-p.value*3.5}`} stroke="#7E22CE" fill="none" strokeWidth="1.5"/>;})}</svg>{word&&<p className="text-xs text-slate-600">Âm vị ứng viên: {result.phones.filter(p=>p.start<word.end&&p.end>word.start).map(p=>p.text).join(" · ")}</p>}<p className="text-xs text-slate-600">Ranh giới do mô hình ép khớp, không phải xác nhận phát âm đúng. Không chấm điểm.</p></>}
 </section>;
}
