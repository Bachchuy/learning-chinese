"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import { BookOpen, Headphones, RotateCcw, Volume2 } from "lucide-react";
import { greetingReading } from "@/core/curriculum/catalog";

const endpoint = "/api/local-textbook-audio/hanyu/v1/l1";
const control = "inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-[#8190A6] bg-white px-3 text-sm font-medium hover:bg-[#F8FAFC] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--primary)]";

export function TextbookReading({ audioRef, onStart, onSpeak, speaking }: {
  audioRef: RefObject<HTMLAudioElement | null>;
  onStart: () => void;
  onSpeak: () => void;
  speaking: boolean;
}) {
  const [pinyin, setPinyin] = useState(true);
  const [translation, setTranslation] = useState(true);
  const [source, setSource] = useState<string | null>(null);
  const [fileName, setFileName] = useState("Quyển 1 Bài 1.mp3");
  const [status, setStatus] = useState("Đang kiểm tra bản thu gốc…");
  const [rate, setRate] = useState(1);
  const [loop, setLoop] = useState(false);
  const blobRef = useRef<string | null>(null);
  const chosenRef = useRef(false);

  useEffect(() => {
    const controller = new AbortController();
    fetch(endpoint, { method: "HEAD", cache: "no-store", signal: controller.signal })
      .then(res => {
        if (chosenRef.current || controller.signal.aborted) return;
        if (res.ok) { setSource(endpoint); setStatus("Đã nạp bản thu gốc từ thư viện local."); }
        else setStatus("Chọn file MP3 giáo trình của bạn để nghe nguyên bài.");
      })
      .catch(() => { if (!controller.signal.aborted && !chosenRef.current) setStatus("Chọn file MP3 giáo trình của bạn để nghe nguyên bài."); });
    return () => { controller.abort(); if (blobRef.current) URL.revokeObjectURL(blobRef.current); };
  }, []);

  function loadFile(file: File | undefined) {
    if (!file) return;
    if (!/\.mp3$/i.test(file.name) && file.type !== "audio/mpeg") {
      setStatus("Vui lòng chọn file MP3."); return;
    }
    chosenRef.current = true;
    audioRef.current?.pause();
    if (blobRef.current) URL.revokeObjectURL(blobRef.current);
    blobRef.current = URL.createObjectURL(file);
    setSource(blobRef.current); setFileName(file.name);
    setStatus("Đã chọn bản thu từ thiết bị. File không được tải lên máy chủ.");
  }

  function playSettings() {
    if (audioRef.current) {
      audioRef.current.playbackRate = rate;
      audioRef.current.preservesPitch = true;
    }
  }

  return <div className="space-y-5">
    <div className="flex items-center gap-2 text-xs font-semibold tracking-wider text-[#0369A1]"><BookOpen aria-hidden="true" className="size-4"/> 课文 · BÀI ĐỌC</div>
    <p className="text-sm leading-6 text-[#475569]">Đọc hội thoại, nghe lời chào và tập nói lần lượt hai vai. Có thể ẩn phiên âm và nghĩa để tự kiểm tra.</p>
    <div className="flex flex-wrap gap-2">
      <button className={control} aria-pressed={pinyin} onClick={()=>setPinyin(v=>!v)}>{pinyin?"Ẩn Pinyin":"Hiện Pinyin"}</button>
      <button className={control} aria-pressed={translation} onClick={()=>setTranslation(v=>!v)}>{translation?"Ẩn nghĩa":"Hiện nghĩa"}</button>
    </div>
    <div className="space-y-3">
      {greetingReading.lines.map(line=><div key={line.speaker} className="flex items-start gap-3">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] font-semibold text-[var(--primary)]">{line.speaker}</span>
        <div className="min-w-0 flex-1 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-4">
          <p lang="zh-Hans" className="hanzi text-3xl font-semibold leading-relaxed">{line.hanzi}</p>
          {pinyin&&<p className="mt-1 text-base font-medium">{line.pinyin}</p>}
          {translation&&<p className="mt-1 text-sm text-[#475569]">{line.meaning}</p>}
        </div>
      </div>)}
    </div>
    <button className={control} aria-pressed={speaking} onClick={onSpeak}><Volume2 aria-hidden="true" className="size-4"/>{speaking?"Dừng lời chào":"Nghe mẫu lời chào"}</button>
    <p className="text-xs leading-5 text-[#475569]">Mẫu lời chào dùng bản thu riêng có giấy phép mở; bản thu giáo trình đầy đủ nằm bên dưới.</p>
    <div className="space-y-3 rounded-xl border border-[#E2E8F0] bg-[var(--primary-subtle)] p-4">
      <h3 className="flex items-center gap-2 font-semibold"><Headphones aria-hidden="true" className="size-5 text-[var(--primary)]"/> Nghe nguyên bài · Giáo trình gốc</h3>
      <p className="break-words text-sm font-medium">{fileName}</p>
      <p className="text-xs leading-5 text-[#475569]">Bản thu gốc dài khoảng 12 phút 40 giây. Chứa âm thanh của cả bài 1; chưa xác minh mốc riêng của đoạn hội thoại.</p>
      {source&&<>
        <audio key={source} ref={audioRef} src={source} controls preload="metadata" loop={loop} aria-label="Bản thu giáo trình bài 1" className="block w-full max-w-full" onPlay={onStart} onLoadedMetadata={playSettings} onError={()=>setStatus("Không đọc được file âm thanh. Hãy chọn lại file MP3.")}/>
        <div className="flex flex-wrap gap-2">
          <button className={control} onClick={()=>{if(audioRef.current) audioRef.current.currentTime=0;}}><RotateCcw aria-hidden="true" className="size-4"/> Về đầu</button>
          <button className={control} aria-pressed={rate!==1} onClick={()=>{const next=rate===1?0.75:1;setRate(next);if(audioRef.current){audioRef.current.playbackRate=next;audioRef.current.preservesPitch=true;}}}>{rate===1?"Tốc độ 1×":"Tốc độ 0,75×"}</button>
          <button className={control} aria-pressed={loop} onClick={()=>setLoop(v=>!v)}>{loop?"Lặp: Bật":"Lặp: Tắt"}</button>
        </div>
      </>}
      <p role="status" className="text-xs leading-5 text-[#475569]">{status}</p>
      <label className="block text-xs font-medium">Chọn MP3 khác từ máy (tùy chọn)<input type="file" accept=".mp3,audio/mpeg" onChange={e=>loadFile(e.target.files?.[0])} className="mt-2 block min-h-11 w-full max-w-full text-sm file:mr-2 file:rounded-md file:border-0 file:bg-white file:px-3 file:py-2 file:text-sm file:font-medium focus-visible:outline-2"/></label>
    </div>
    <aside className="rounded-lg border-l-4 border-[var(--primary)] bg-[#F8FAFC] p-4 text-sm leading-6">
      <p className="font-semibold">Luyện nói theo vai</p>
      <p className="mt-1">Nghe mẫu, đọc vai A, rồi tự đáp lại vai B. Trong lời chào hai thanh 3 liên tiếp, âm đầu thường chuyển sang thanh 2; cách viết Pinyin chuẩn vẫn giữ dấu thanh gốc.</p>
    </aside>
    <p className="text-xs text-[#475569]">Nguồn: Giáo trình Hán ngữ, tập 1 quyển thượng, bài 1, trang in 1 (PDF trang 19).</p>
  </div>;
}
