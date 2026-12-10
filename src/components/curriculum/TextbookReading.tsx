"use client";

import { useState } from "react";
import { BookOpen, Volume2, Square } from "lucide-react";
import { greetingReading } from "@/core/curriculum/catalog";

const control = "inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-[#8190A6] bg-white px-3 text-sm font-medium hover:bg-[#F8FAFC] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--primary)]";

export function TextbookReading({ onSpeak, playing, localAvailable }: {
  onSpeak: (target: string) => void;
  playing: string | null;
  localAvailable: boolean;
}) {
  const [pinyin, setPinyin] = useState(true);
  const [translation, setTranslation] = useState(true);
  const speakerButton = (target: string, label: string) => <button type="button" className={control} aria-pressed={playing===target} onClick={()=>onSpeak(target)}>{playing===target?<Square aria-hidden="true" className="size-4"/>:<Volume2 aria-hidden="true" className="size-4"/>}{playing===target?"Dừng":label}</button>;
  return <div className="space-y-5">
    <div className="flex items-center gap-2 text-xs font-semibold tracking-wider text-[#0369A1]"><BookOpen aria-hidden="true" className="size-4"/> 课文 · BÀI ĐỌC</div>
    <div className="rounded-xl border border-[#E2E8F0] bg-[var(--primary-subtle)] p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div><p className="text-xs font-medium text-[#475569]">第一课 · Bài 1</p><p lang="zh-Hans" className="hanzi text-4xl font-semibold">你好</p></div>
        {localAvailable?speakerButton("reading","Nghe cả bài khóa"):speakerButton("你好","Nghe mẫu lời chào")}
      </div>
      <p className="mt-2 text-xs text-[#475569]">{localAvailable?"Bản thu gốc đã tách riêng đoạn hội thoại (3 giây).":"Bản thu gốc không có trên thiết bị này; sử dụng bản thu mẫu có giấy phép mở."}</p>
    </div>
    <div className="flex flex-wrap gap-2">
      <button className={control} aria-pressed={pinyin} onClick={()=>setPinyin(v=>!v)}>{pinyin?"Ẩn Pinyin":"Hiện Pinyin"}</button>
      <button className={control} aria-pressed={translation} onClick={()=>setTranslation(v=>!v)}>{translation?"Ẩn nghĩa":"Hiện nghĩa"}</button>
    </div>
    <div className="space-y-3">
      {greetingReading.lines.map(line=><div key={line.speaker} className="flex items-start gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] font-semibold text-[var(--primary)]">{line.speaker}</span>
        <div className={`min-w-0 flex-1 rounded-lg border p-4 ${playing===`reading-${line.speaker.toLowerCase()}`?"border-[var(--primary)] bg-[var(--primary-subtle)]":"border-[#E2E8F0] bg-[#F8FAFC]"}`}>
          <div className="flex items-start justify-between gap-2"><p lang="zh-Hans" className="hanzi text-3xl font-semibold leading-relaxed">{line.hanzi}</p>{localAvailable&&<button className="flex size-11 shrink-0 items-center justify-center rounded-lg border border-[#8190A6] bg-white text-[var(--primary)] focus-visible:outline-2" aria-label={playing===`reading-${line.speaker.toLowerCase()}`?`Dừng vai ${line.speaker}`:`Nghe vai ${line.speaker}`} aria-pressed={playing===`reading-${line.speaker.toLowerCase()}`} onClick={()=>onSpeak(`reading-${line.speaker.toLowerCase()}`)}>{playing===`reading-${line.speaker.toLowerCase()}`?<Square aria-hidden="true" className="size-4"/>:<Volume2 aria-hidden="true" className="size-5"/>}</button>}</div>
          {pinyin&&<p className="mt-1 text-base font-medium">{line.pinyin}</p>}
          {translation&&<p className="mt-1 text-sm text-[#475569]">{line.meaning}</p>}
        </div>
      </div>)}
    </div>
    <aside className="rounded-lg border-l-4 border-[var(--primary)] bg-[#F8FAFC] p-4 text-sm leading-6">
      <p className="font-semibold">Luyện nói theo vai</p>
      <p className="mt-1">Nghe hai lượt, sau đó tự đọc vai A và đáp lại vai B. Trong lời chào hai thanh 3 liên tiếp, âm đầu thường chuyển sang thanh 2; cách viết Pinyin giữ dấu thanh gốc.</p>
    </aside>
    <p className="text-xs text-[#475569]">Bài khóa đầy đủ của bài 1 gồm hai lượt chào trên. Nguồn: Giáo trình Hán ngữ, tập 1 quyển thượng, trang in 1 (PDF trang 19).</p>
  </div>;
}
