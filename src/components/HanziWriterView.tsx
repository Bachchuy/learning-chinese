"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import { Play, SkipForward, Edit3, RotateCw, Volume2 } from "lucide-react";

interface HanziWriterInstance {
  animateCharacter: (opts?: { onComplete?: () => void }) => void;
  animateStroke: (n: number, opts?: { onComplete?: () => void }) => void;
  hideCharacter: (opts?: { duration?: number }) => void;
  cancelAnimation?: () => void;
  cancelQuiz?: () => void;
  quiz: (opts?: {
    onMistake?: () => void;
    onComplete?: () => void;
  }) => void;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type HanziWriterLib = { create: (el: string | HTMLElement, char: string, opts: Record<string, any>) => HanziWriterInstance };

interface HanziWriterViewProps {
  hanzi: string;
  pinyin?: string;
  meaning?: string;
  onSpeak?: (char: string) => void;
  canSpeak?: (char: string) => boolean;
  onQuizComplete?: (char: string) => void;
  onContinue?: () => void;
  continueLabel?: string;
}

export function HanziWriterView({
  hanzi,
  pinyin,
  meaning, onSpeak, canSpeak, onQuizComplete, onContinue, continueLabel,
}: HanziWriterViewProps) {
  // Lọc chỉ lấy các ký tự chữ Hán (bỏ dấu cách, dấu câu)
  const chars = React.useMemo(() => {
    return Array.from(hanzi.trim()).filter((c) => /[\u4e00-\u9fa5]/.test(c));
  }, [hanzi]);

  const [activeCharIndex, setActiveCharIndex] = useState(0);
  const selectedChar = chars[activeCharIndex] || chars[0] || "";

  const [mode, setMode] = useState<"animate" | "step" | "quiz">("animate");
  const [isAnimating, setIsAnimating] = useState(false);
  const [currentStroke, setCurrentStroke] = useState(0);
  const [totalStrokes, setTotalStrokes] = useState<number | null>(null);
  const [quizMistakes, setQuizMistakes] = useState(0);
  const [isQuizDone, setIsQuizDone] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [error, setError] = useState<string | null>(null);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const writerRef = useRef<HanziWriterInstance | null>(null);
  const [lib, setLib] = useState<HanziWriterLib | null>(null);
  const generation = useRef(0);
  const disposeWriter=useCallback(()=>{generation.current++;writerRef.current?.cancelQuiz?.();writerRef.current?.cancelAnimation?.();writerRef.current=null;},[]);

  // Dynamic import hanzi-writer một lần trên client
  useEffect(() => {
    let live = true;
    import("hanzi-writer").then((mod) => {
      if (live) setLib(() => mod.default as unknown as HanziWriterLib);
    }).catch(()=>{if(live)setError("Không tải được bộ luyện viết.");});
    return ()=>{live=false;disposeWriter();};
  }, [disposeWriter]);

  // Khởi tạo HanziWriter cho ký tự đang chọn
  const initWriter = useCallback((char: string, autoAnimate = true) => {
    if (!lib || !containerRef.current || !char) return;
    disposeWriter();
    const version=generation.current;
    setTotalStrokes(null);

    setError(null);
    setIsAnimating(false);
    setIsQuizDone(false);
    setQuizMistakes(0);
    setCurrentStroke(0);

    // Xóa nội dung SVG cũ
    containerRef.current.innerHTML = "";

    try {
      const writer = lib.create(containerRef.current, char, {
        width: 240,
        height: 240,
        padding: 12,
        showOutline: true,
        strokeColor: "#1D4ED8",
        outlineColor: "#E2E8F0",
        drawingColor: "#2563EB",
        highlightColor: "#1D4ED8",
        strokeAnimationSpeed: speed,
        delayBetweenStrokes: 500 / speed,
        renderer: "svg",
        charDataLoader(c: string, onLoad: (data: unknown) => void, onError: () => void) {
          fetch(`https://cdn.jsdelivr.net/npm/hanzi-writer-data@2.0.1/${encodeURIComponent(c)}.json`)
            .then((res) => {
              if (!res.ok) throw new Error("not found");
              return res.json();
            })
            .then(onLoad)
            .catch(onError);
        },
        onLoadCharDataSuccess(data: { strokes: unknown[] }) {
          if(generation.current!==version)return;
          setTotalStrokes(data.strokes.length);
          setError(null);
          if(autoAnimate){setIsAnimating(true);
          writer.animateCharacter({
            onComplete: () => {if(generation.current===version)setIsAnimating(false);},
          });}else writer.hideCharacter({duration:0});
        },
        onLoadCharDataError() {
          if(generation.current===version)setError(`Chưa có dữ liệu nét cho chữ "${char}"`);
        },
      });

      writerRef.current = writer;
    } catch {
      setError("Không thể khởi tạo bộ vẽ nét.");
    }
  }, [speed, lib, disposeWriter]);

  // Cập nhật writer khi đổi ký tự
  useEffect(() => {
    if (selectedChar) {
      const timer = setTimeout(() => {
        initWriter(selectedChar);
      }, 50);
      return () => {clearTimeout(timer);disposeWriter();};
    }
  }, [selectedChar, initWriter, disposeWriter]);

  // Reset index khi đổi từ vựng
  useEffect(() => {
    const timer = setTimeout(() => {
      setActiveCharIndex(0);
    }, 0);
    return () => clearTimeout(timer);
  }, [hanzi]);

  // Hành động: Chạy toàn bộ animation
  const handlePlayAnimate = () => {
    if (!writerRef.current || totalStrokes===null) return;
    try {
      if (typeof writerRef.current.cancelAnimation === "function") {
        writerRef.current.cancelAnimation();
      }
    } catch {
      // bỏ qua nếu animation đang chạy
    }
    setIsAnimating(true);
    setCurrentStroke(0);
    writerRef.current.animateCharacter({
      onComplete: () => setIsAnimating(false),
    });
  };

  // Hành động: Xem từng nét (Step mode)
  const handleStepStroke = () => {
    if (!writerRef.current || totalStrokes === null) return;
    try {
      if (typeof writerRef.current.cancelAnimation === "function") {
        writerRef.current.cancelAnimation();
      }
    } catch {
      // bỏ qua
    }
    const next = currentStroke < totalStrokes ? currentStroke : 0;
    if (next === 0) {
      writerRef.current.hideCharacter({ duration: 0 });
    }
    const version=generation.current;
    setIsAnimating(true);
    writerRef.current.animateStroke(next, {
      onComplete: () => {if(generation.current===version){setCurrentStroke(next+1);setIsAnimating(false);}},
    });
    setCurrentStroke(next);
  };

  // Hành động: Bắt đầu bài tập luyện viết (Quiz mode)
  const handleStartQuiz = () => {
    if (!writerRef.current || totalStrokes===null) return;
    try {
      if (typeof writerRef.current.cancelAnimation === "function") {
        writerRef.current.cancelAnimation();
      }
    } catch {
      // bỏ qua
    }
    const version=generation.current;
    setIsAnimating(false);
    setMode("quiz");
    setQuizMistakes(0);
    setIsQuizDone(false);
    writerRef.current.quiz({
      onMistake: () => {if(generation.current===version)setQuizMistakes((m) => m + 1);},
      onComplete: () => {if(generation.current===version){setIsQuizDone(true);onQuizComplete?.(selectedChar);}},
    });
  };

  // Phát âm chữ Hán
  const handleSpeak = (text: string) => {
    if(onSpeak){onSpeak(text);return;}
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = "zh-CN";
      window.speechSynthesis.speak(utterance);
    }
  };

  return (
    <div className="space-y-5 animate-in fade-in duration-200">
      {/* Tiêu đề & Thông tin bổ trợ */}
      <div className="flex flex-wrap items-center justify-between gap-3 p-4 bg-[#F8FAFC] rounded-2xl border border-[#F1F5F9]">
        <div>
          <h4 className="font-bold text-[15px] text-[#0F172A] flex items-center gap-2">
            <span>✍️ Nét bút thuận & Luyện viết</span>
          </h4>
          <p className="text-[13px] text-[#64748B]">
            {pinyin && <span className="text-[#1D4ED8] font-semibold mr-2">{pinyin}</span>}
            {meaning && <span>{meaning}</span>}
          </p>
        </div>

        {/* Tabs chọn ký tự (nếu từ có 2 chữ trở lên) */}
        {chars.length > 1 && (
          <div className="flex items-center gap-1.5 bg-white p-1 rounded-xl border border-[#E2E8F0] shadow-2xs">
            <span className="text-[12px] text-[#64748B] font-semibold px-2">Chọn chữ:</span>
            {chars.map((char, idx) => (
              <button
                key={`${char}-${idx}`}
                type="button"
                onClick={() => {
                  setActiveCharIndex(idx);
                  setMode("animate");
                }}
                className={`w-9 h-9 rounded-lg text-base font-bold transition-all border ${
                  selectedChar === char
                    ? "bg-[#EFF6FF] text-[#1D4ED8] border-[#1D4ED8] shadow-xs"
                    : "bg-white text-[#475569] border-[#E2E8F0] hover:bg-[#F8FAFC]"
                }`}
              >
                {char}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* KHUNG VẼ CANVAS & Ô KẺ MỄ */}
      <div className="flex flex-col items-center">
        <div className="relative w-[240px] max-w-full h-[240px] rounded-2xl border-2 border-[#CBD5E1] bg-white shadow-inner flex items-center justify-center touch-none overflow-hidden select-none">
          {/* Lưới chữ Mễ (Mizi grid) */}
          <svg
            className="absolute inset-0 w-full h-full pointer-events-none text-[#CBD5E1]"
            stroke="currentColor"
            strokeWidth="1"
            strokeDasharray="4 4"
          >
            <line x1="0" y1="0" x2="240" y2="240" stroke="#E2E8F0" />
            <line x1="240" y1="0" x2="0" y2="240" stroke="#E2E8F0" />
            <line x1="120" y1="0" x2="120" y2="240" stroke="#CBD5E1" />
            <line x1="0" y1="120" x2="240" y2="120" stroke="#CBD5E1" />
          </svg>

          {/* Div chứa SVG do HanziWriter sinh ra */}
          <div ref={containerRef} className="z-10 cursor-crosshair touch-none" />
        </div>

        {/* Thông số nét & trạng thái */}
        <div className="mt-2.5 text-center">
          {error ? (
            <p className="text-[13px] text-red-600 font-medium">{error}</p>
          ) : totalStrokes !== null ? (
            <p className="text-[13px] text-[#64748B]">
              Tổng cộng: <strong className="text-[#0F172A]">{totalStrokes}</strong> nét
              {mode === "step" && (
                <span> · Nét thứ: <strong className="text-[#1D4ED8]">{Math.min(currentStroke, totalStrokes)}</strong></span>
              )}
            </p>
          ) : <p role="status" className="text-sm text-slate-500">Đang tải dữ liệu nét…</p>}

          {mode === "quiz" && (
            <div className="mt-1">
              {isQuizDone ? (
                <span className="text-[13px] font-bold text-green-600 bg-green-50 px-3 py-1 rounded-full border border-green-200">
                  {quizMistakes===0?"Viết đúng tất cả các nét!":"Đã hoàn thành chữ!"} · Sai {quizMistakes} lần
                </span>
              ) : (
                <span className="text-[13px] text-[#64748B]">
                  Vẽ từng nét theo mẫu · Đã sai: <strong className="text-red-500">{quizMistakes}</strong> lần
                </span>
              )}
            </div>
          )}
        </div>
      </div>

      {isQuizDone && mode==="quiz" && (onContinue || activeCharIndex<chars.length-1) && <div className="flex justify-center">
        <button type="button" className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-blue-700 px-6 font-semibold text-white hover:bg-blue-800 focus-visible:outline-2" onClick={()=>{if(onContinue)onContinue();else{setActiveCharIndex(i=>i+1);setMode("animate");setIsQuizDone(false);}}}>{onContinue?continueLabel??"Tiếp theo":"Tiếp theo: "+chars[activeCharIndex+1]} <SkipForward className="size-4" aria-hidden="true"/></button>
      </div>}

      {/* CHUYỂN CHẾ ĐỘ: Xem nét / Từng nét / Tập viết */}
      <div className="flex items-center justify-center gap-1.5 p-1 bg-[#F1F5F9] rounded-xl border border-[#E2E8F0] max-w-sm mx-auto">
        <button
          type="button"
          onClick={() => {
            setMode("animate");
            initWriter(selectedChar);
          }}
          className={`flex-1 py-1.5 rounded-lg text-[13px] font-semibold transition-all flex items-center justify-center gap-1.5 ${
            mode === "animate"
              ? "bg-white text-[#1D4ED8] shadow-2xs"
              : "text-[#64748B] hover:text-[#0F172A]"
          }`}
        >
          <Play className="w-3.5 h-3.5" />
          <span>Xem nét</span>
        </button>
        <button
          type="button"
          onClick={() => {
            setMode("step");
            initWriter(selectedChar,false);
          }}
          className={`flex-1 py-1.5 rounded-lg text-[13px] font-semibold transition-all flex items-center justify-center gap-1.5 ${
            mode === "step"
              ? "bg-white text-[#1D4ED8] shadow-2xs"
              : "text-[#64748B] hover:text-[#0F172A]"
          }`}
        >
          <SkipForward className="w-3.5 h-3.5" />
          <span>Từng nét</span>
        </button>
        <button
          type="button"
          onClick={handleStartQuiz}
          disabled={totalStrokes===null}
          className={`flex-1 py-1.5 rounded-lg text-[13px] font-semibold transition-all flex items-center justify-center gap-1.5 ${
            mode === "quiz"
              ? "bg-white text-[#1D4ED8] shadow-2xs"
              : "text-[#64748B] hover:text-[#0F172A]"
          }`}
        >
          <Edit3 className="w-3.5 h-3.5" />
          <span>Tập viết</span>
        </button>
      </div>

      {/* CÁC NÚT ĐIỀU KHIỂN HÀNH ĐỘNG */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-1 max-w-md mx-auto">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => handleSpeak(selectedChar)}
            disabled={canSpeak?!canSpeak(selectedChar):false}
            aria-label="Phát âm chữ đang viết"
            className="p-2.5 rounded-xl border border-[#E2E8F0] hover:bg-[#F8FAFC] text-[#64748B] hover:text-[#1D4ED8] transition-colors disabled:opacity-40"
            title="Phát âm"
          >
            <Volume2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => {setMode("animate");initWriter(selectedChar);}}
            className="p-2.5 rounded-xl border border-[#E2E8F0] hover:bg-[#F8FAFC] text-[#64748B] hover:text-[#0F172A] transition-colors"
            title="Vẽ lại từ đầu"
            aria-label="Vẽ lại từ đầu"
          >
            <RotateCw className="w-4 h-4" />
          </button>
        </div>

        {mode === "animate" && (
          <div className="flex items-center gap-2">
            <select
              value={speed}
              onChange={(e) => setSpeed(Number(e.target.value))}
              className="h-10 px-2.5 rounded-xl border border-[#E2E8F0] text-[13px] text-[#0F172A] bg-white outline-none"
            >
              <option value={0.5}>0.5x Chậm</option>
              <option value={1}>1.0x Thường</option>
              <option value={1.5}>1.5x Nhanh</option>
            </select>
            <button
              type="button"
              onClick={handlePlayAnimate}
              disabled={isAnimating || totalStrokes===null}
              className="h-10 px-4 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-[13px] font-bold shadow-xs transition-colors flex items-center gap-1.5 disabled:opacity-50"
            >
              <Play className="w-4 h-4" />
              <span>Phát lại</span>
            </button>
          </div>
        )}

        {mode === "step" && (
          <button
            type="button"
            onClick={handleStepStroke}
            disabled={totalStrokes===null || isAnimating}
            className="h-10 px-5 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-[13px] font-bold shadow-xs transition-colors flex items-center gap-1.5"
          >
            <SkipForward className="w-4 h-4" />
            <span>Nét tiếp theo</span>
          </button>
        )}

        {mode === "quiz" && (
          <button
            type="button"
            onClick={handleStartQuiz}
            className="h-10 px-5 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-[13px] font-bold shadow-xs transition-colors flex items-center gap-1.5"
          >
            <RotateCw className="w-4 h-4" />
            <span>Thử lại</span>
          </button>
        )}
      </div>
    </div>
  );
}
