"use client";
import { Volume2, Square } from "lucide-react";
import { lessonOneInitials, lessonOneFinals, lessonOneCombinations } from "@/core/curriculum/lesson-one";

export const audioKey = (kind: string, value: string) => kind+"-"+value.replace("ü","v");
const group = (initial:string) => ["b","p","m","f"].includes(initial)?"Môi":["d","t","n","l"].includes(initial)?"Đầu lưỡi":["g","k","h"].includes(initial)?"Gốc lưỡi":"Không thanh mẫu";
const colors: Record<string,string> = {"Môi":"bg-blue-50 text-blue-800 border-blue-200","Đầu lưỡi":"bg-emerald-50 text-emerald-800 border-emerald-200","Gốc lưỡi":"bg-amber-50 text-amber-900 border-amber-200","Không thanh mẫu":"bg-slate-50 text-slate-700 border-slate-200"};
export function PhoneticMatrix({playing,onSpeak,available}:{playing:string|null;onSpeak:(id:string)=>void;available:boolean}){
 function cell(id:string,label:string,style:string, accessible:string){
  const active=playing===id;
  return <button key={id} type="button" disabled={!available} aria-label={active?"Dừng "+accessible:"Nghe "+accessible} aria-pressed={active} onClick={()=>onSpeak(id)} className={`relative flex min-h-12 min-w-12 items-center justify-center gap-1 rounded-lg border px-2 text-base font-semibold transition-colors motion-safe:transition-transform motion-safe:active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:opacity-50 ${active?"border-blue-700 bg-blue-700 text-white shadow-sm":style+" hover:ring-2 hover:ring-blue-300"}`}>{label}{active?<Square aria-hidden="true" className="size-3 shrink-0 motion-safe:animate-pulse"/>:<Volume2 aria-hidden="true" className="size-3 shrink-0 opacity-60"/>}</button>;
 }
 const groupPlay=(id:string,label:string)=>available&&<button type="button" aria-pressed={playing===id} onClick={()=>onSpeak(id)} className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-slate-400 px-3 text-sm font-semibold hover:bg-slate-50 focus-visible:outline-2"><Volume2 className="size-4" aria-hidden="true"/>{playing===id?"Dừng":label}</button>;
 return <div className="space-y-5">
  {!available&&<p className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm text-slate-600">Các ô phát âm riêng cần bộ âm thanh giáo trình local. Bản công khai vẫn có các mẫu phát âm được cấp phép ở phần bên dưới.</p>}
  <section className="space-y-3 rounded-xl border border-slate-200 p-3 sm:p-4">
   <div className="flex flex-wrap items-center justify-between gap-2"><h3 className="font-semibold">Thanh mẫu · 声母</h3>{groupPlay("initials","Nghe thanh mẫu")}</div>
   <div className="grid grid-cols-4 gap-2">{lessonOneInitials.map(v=>cell(audioKey("initial",v),v,colors[group(v)],"thanh mẫu "+v))}</div>
  </section>
  <section className="space-y-3 rounded-xl border border-slate-200 p-3 sm:p-4">
   <div className="flex flex-wrap items-center justify-between gap-2"><h3 className="font-semibold">Vận mẫu · 韵母</h3>{groupPlay("finals","Nghe vận mẫu")}</div>
   <div className="grid grid-cols-4 gap-2">{lessonOneFinals.map(v=>cell(audioKey("final",v),v,"bg-violet-50 text-violet-800 border-violet-200","vận mẫu "+v))}</div>
  </section>
  <section className="space-y-3 rounded-xl border border-slate-200 p-3 sm:p-4">
   <div className="flex flex-wrap items-center justify-between gap-2"><h3 className="font-semibold">Bảng ghép âm · 拼音</h3>{groupPlay("combinations","Nghe cả bảng")}</div>
   <p className="text-xs leading-5 text-slate-600">Hàng là thanh mẫu, cột là vận mẫu. Bấm từng ô để nghe chính âm tiết đó. Ô trống là tổ hợp không có trong bảng của bài này, không có nghĩa mọi tổ hợp đó đều bất hợp pháp trong tiếng Quan thoại.</p>
   <div className="flex flex-wrap gap-2">{Object.entries(colors).map(([g,c])=><span key={g} className={`rounded-md border px-2 py-1 text-xs ${c}`}>{g}</span>)}</div>
   <div className="max-w-full overflow-x-auto rounded-lg border border-slate-200" tabIndex={0} aria-label="Bảng ghép âm có thể cuộn ngang">
    <table className="w-full min-w-[720px] table-fixed border-separate border-spacing-1 text-center"><caption className="sr-only">Bảng 86 âm tiết theo thanh mẫu và vận mẫu</caption>
     <thead><tr><th scope="col" className="sticky left-0 z-10 bg-white text-xs text-slate-600">声母 / 韵母</th>{lessonOneFinals.map(v=><th scope="col" key={v} className="text-sm font-semibold text-violet-800">{v}</th>)}</tr></thead>
     <tbody>{lessonOneCombinations.map(([initial,values])=>{const syllables=values.split(" ");return <tr key={initial}><th scope="row" className="sticky left-0 z-10 bg-white"><button disabled={!available} type="button" className="min-h-12 w-full rounded-md border border-slate-200 text-sm hover:bg-slate-100 focus-visible:outline-2" onClick={()=>onSpeak("combine-"+(initial==="∅"?"zero":initial))} aria-label={"Nghe hàng "+initial} aria-pressed={playing==="combine-"+(initial==="∅"?"zero":initial)}>{initial}<Volume2 className="mx-auto size-3" aria-hidden="true"/></button></th>{lessonOneFinals.map(final=>{const candidate=initial==="∅"?({i:"yi",u:"wu","ü":"yu"} as Record<string,string>)[final]:initial+final;return <td key={final} className="align-middle">{candidate&&syllables.includes(candidate)?cell(audioKey("syllable",candidate),candidate,colors[group(initial)],candidate):<span className="block min-h-12 rounded-md bg-slate-50" aria-label="Không có trong bài"/>}</td>;})}</tr>;})}</tbody>
    </table>
   </div>
   <p className="text-xs text-slate-500">Trên điện thoại, vuốt ngang bảng. Nút ở đầu mỗi hàng phát cả nhóm.</p>
  </section>
 </div>
}
