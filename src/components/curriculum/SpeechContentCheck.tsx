"use client";
import { useEffect, useRef, useState } from "react";
import { compareTranscript } from "@/core/curriculum/speaking-studio";
type Recognition = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  abort: () => void;
};
type Browser = Window & {
  SpeechRecognition?: new () => Recognition;
  webkitSpeechRecognition?: new () => Recognition;
};
export function SpeechContentCheck({
  target,
  onResult,
  onBeforeCapture,
}: {
  target: string;
  onResult: (r: "match" | "different") => void;
  onBeforeCapture?: () => void;
}) {
  const [consent, setConsent] = useState(false),
    [active, setActive] = useState(false),
    [result, setResult] = useState(""),
    [message, setMessage] = useState("");
  const rec = useRef<Recognition | null>(null),
    timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
      if (rec.current) {
        rec.current.onresult = null;
        rec.current.onerror = null;
        rec.current.onend = null;
        rec.current.abort();
      }
    },
    []
  );
  function stop() {
    if (timer.current) clearTimeout(timer.current);
    if (rec.current) {
      const r = rec.current;
      rec.current = null;
      r.onresult = null;
      r.onerror = null;
      r.onend = null;
      try {
        r.abort();
      } catch {}
    }
    setActive(false);
  }
  function start() {
    if (!consent || active) return;
    const w = window as Browser,
      C = w.SpeechRecognition ?? w.webkitSpeechRecognition;
    if (!C) {
      setMessage("Trình duyệt chưa hỗ trợ nhận dạng giọng nói. Hãy thu âm và tự đối chiếu.");
      return;
    }
    try {
      onBeforeCapture?.();
      const r = new C();
      rec.current = r;
      r.lang = "zh-CN";
      r.continuous = false;
      r.interimResults = false;
      r.maxAlternatives = 1;
      setResult("");
      setMessage("");
      r.onresult = (e) => {
        const t = e.results[0]?.[0]?.transcript ?? "";
        setResult(t);
        const m = compareTranscript(t, target);
        if (m !== "unavailable") {
          onResult(m);
          setMessage(
            m === "match"
              ? "Nhận dạng khớp câu mẫu."
              : "Nhận dạng khác câu mẫu; có thể do cách diễn đạt khác hoặc lỗi nhận dạng."
          );
        }
      };
      r.onerror = () => setMessage("Không nhận dạng được. Hãy thử lại hoặc tự nghe bản thu.");
      r.onend = () => {
        if (timer.current) clearTimeout(timer.current);
        setActive(false);
      };
      r.start();
      setActive(true);
      timer.current = setTimeout(stop, 15000);
    } catch {
      setActive(false);
      setMessage("Không mở được nhận dạng giọng nói.");
    }
  }
  return (
    <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-3">
      <p className="text-sm font-semibold">Nhận dạng nội dung nói (tùy chọn)</p>
      <label className="flex items-start gap-2 text-sm text-slate-700">
        <input
          type="checkbox"
          className="mt-1 size-4"
          checked={consent}
          onChange={(e) => {
            setConsent(e.target.checked);
            if (!e.target.checked) stop();
          }}
        />
        Tôi đồng ý cho trình duyệt nhận dạng lời nói; âm thanh có thể được gửi đến dịch vụ của trình
        duyệt.
      </label>
      <button
        className="min-h-11 rounded-xl border border-emerald-300 px-3 text-sm font-semibold text-emerald-800 disabled:opacity-50"
        disabled={!consent}
        onClick={active ? stop : start}
      >
        {active ? "Dừng nhận dạng" : "Nói để nhận dạng"}
      </button>
      {result && (
        <p lang="zh-Hans" className="hanzi text-xl">
          {result}
        </p>
      )}
      {message && (
        <p role="status" className="text-sm">
          {message}
        </p>
      )}
      <p className="text-xs text-slate-600">
        Lần nói riêng, không gửi bản thu cục bộ. So sánh văn bản với câu mẫu, không chấm phát âm.
        Không lưu transcript.
      </p>
    </div>
  );
}
