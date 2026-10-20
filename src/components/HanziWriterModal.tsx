"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import { X, Play, SkipForward, Edit3, RotateCw, Volume2 } from "lucide-react";

// Định nghĩa interface tương tác với hanzi-writer
interface HanziWriterInstance {
  animateCharacter: (opts?: { onComplete?: () => void }) => void;
  animateStroke: (n: number, opts?: { onComplete?: () => void }) => void;
  hideCharacter: (opts?: { duration?: number }) => void;
  cancelAnimation?: () => void;
  quiz: (opts?: {
    onMistake?: () => void;
    onComplete?: () => void;
  }) => void;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type HanziWriterLib = { create: (el: string | HTMLElement, char: string, opts: Record<string, any>) => HanziWriterInstance };

interface HanziWriterModalProps {
  isOpen: boolean;
  onClose: () => void;
  hanzi: string;
  pinyin?: string;
  meaning?: string;
}

export function HanziWriterModal({
  isOpen,
  onClose,
  hanzi,
  pinyin,
  meaning,
}: HanziWriterModalProps) {
    // Lọc chỉ lấy các ký tự chữ Hán (dùng useMemo để không tạo lại mảng vô cớ)
  const chars = React.useMemo(() => {
    return Array.from(hanzi.trim()).filter((c) => /[\u4e00-\u9fa5]/.test(c));
  }, [hanzi]);

  // Nếu người dùng chủ động bấm chọn chữ khác thì lưu vào đây, còn không thì mặc định là chars[0]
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
  const libRef = useRef<HanziWriterLib | null>(null);

    // Dynamic import hanzi-writer một lần trên client
  useEffect(() => {
    import("hanzi-writer").then((mod) => {
      libRef.current = mod.default as unknown as HanziWriterLib;
    });
  }, []);

  // Khởi tạo HanziWriter cho ký tự đang chọn
  const initWriter = useCallback((char: string) => {
    if (!libRef.current || !containerRef.current || !char) return;

    setError(null);
    setIsAnimating(false);
    setIsQuizDone(false);
    setQuizMistakes(0);
    setCurrentStroke(0);

    // Xóa nội dung SVG cũ
    containerRef.current.innerHTML = "";

    try {
      const writer = libRef.current.create(containerRef.current, char, {
        width: 240,
        height: 240,
        padding: 12,
        showOutline: true,
        strokeColor: "#1D4ED8", // Xanh dương chủ đạo
        outlineColor: "#E2E8F0", // Xám nhạt
        drawingColor: "#DC2626", // Đỏ nổi bật khi người dùng vẽ
        highlightColor: "#2563EB",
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
          setTotalStrokes(data.strokes.length);
          setError(null);
          setIsAnimating(true);
          writer.animateCharacter({
            onComplete: () => setIsAnimating(false),
          });
        },
        onLoadCharDataError() {
          setError(`Chưa có dữ liệu nét cho chữ "${char}"`);
        },
      });

      writerRef.current = writer;
    } catch {
      setError("Không thể khởi tạo bộ vẽ nét.");
    }
  }, [speed]);

  // Cập nhật writer khi đổi ký tự hoặc mở modal
  useEffect(() => {
    if (isOpen && selectedChar) {
      const timer = setTimeout(() => {
        initWriter(selectedChar);
      }, 50);
      return () => clearTimeout(timer);
    }
  }, [isOpen, selectedChar, initWriter]);

  // Hành động: Chạy toàn bộ animation
  const handlePlayAnimate = () => {
    if (!writerRef.current) return;
    try {
    writerRef.current.cancelAnimation?.();
    }catch {
      // Bỏ qua lỗi nếu animation đang chạy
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
      writerRef.current.cancelAnimation?.();
    } catch {
      // Bỏ qua lỗi nếu animation đang chạy
    }
    const next = currentStroke < totalStrokes ? currentStroke : 0;
    if (next === 0) {
      writerRef.current.hideCharacter({ duration: 0 });
    }
    writerRef.current.animateStroke(next, {
      onComplete: () => setCurrentStroke((prev) => prev + 1),
    });
    setCurrentStroke(next);
  };

  // Hành động: Bắt đầu bài tập luyện viết (Quiz mode)
  const handleStartQuiz = () => {
    if (!writerRef.current) return;
    try {
      writerRef.current.cancelAnimation?.();
    } catch {
      // Bỏ qua lỗi nếu animation đang chạy
    }
    setMode("quiz");
    setQuizMistakes(0);
    setIsQuizDone(false);
    writerRef.current.quiz({
      onMistake: () => setQuizMistakes((m) => m + 1),
      onComplete: () => setIsQuizDone(true),
    });
  };

  // Phát âm chữ Hán
  const handleSpeak = (text: string) => {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = "zh-CN";
      window.speechSynthesis.speak(utterance);
    }
  };

    // Lắng nghe phím Escape để đóng modal
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);


  if (!isOpen) return null;

  return (
        <div 
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs animate-in fade-in duration-150"
    >
      <div 
        onClick={(e) => e.stopPropagation()}
        className="bg-white rounded-2xl shadow-xl w-full max-w-lg border border-[#E2E8F0] overflow-hidden"
      >
        {/* HEADER MODAL */}
        <div className="flex items-center justify-between p-4 px-6 border-b border-[#F1F5F9] bg-[#F8FAFC]">
          <div>
            <h3 className="text-base font-bold text-[#0F172A] flex items-center gap-2">
              <span>✍️ Luyện viết chữ Hán</span>
            </h3>
            <p className="text-[13px] text-[#64748B]">
              {pinyin && <span className="text-[#1D4ED8] font-semibold mr-2">{pinyin}</span>}
              {meaning && <span>{meaning}</span>}
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#94A3B8] hover:text-[#0F172A] hover:bg-[#E2E8F0] transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* NỘI DUNG CHÍNH */}
        <div className="p-6 space-y-5">
                    {/* Tabs chọn ký tự (nếu từ có 2 chữ trở lên) */}
          {chars.length > 1 && (
            <div className="flex items-center gap-2 justify-center pb-2">
              <span className="text-[13px] text-[#64748B] font-medium mr-1">Chọn chữ:</span>
              {chars.map((char, idx) => (
                <button
                  key={`${char}-${idx}`}
                  onClick={() => {
                    setActiveCharIndex(idx);
                    setMode("animate");
                  }}
                  className={`w-10 h-10 rounded-xl text-lg font-bold transition-all border ${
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

          {/* KHUNG VẼ CANVAS & Ô KẺ MỄ */}
          <div className="flex flex-col items-center">
            <div className="relative w-[240px] h-[240px] rounded-2xl border-2 border-[#CBD5E1] bg-white shadow-inner flex items-center justify-center touch-none overflow-hidden">
              {/* Lưới chữ Mễ (Mizi grid) */}
              <svg className="absolute inset-0 w-full h-full pointer-events-none text-[#CBD5E1]" stroke="currentColor" strokeWidth="1" strokeDasharray="4 4">
                <line x1="0" y1="0" x2="240" y2="240" stroke="#E2E8F0"/>
                <line x1="240" y1="0" x2="0" y2="240" stroke="#E2E8F0"/>
                <line x1="120" y1="0" x2="120" y2="240" stroke="#CBD5E1"/>
                <line x1="0" y1="120" x2="240" y2="120" stroke="#CBD5E1"/>
              </svg>

              {/* Div chứa SVG do HanziWriter sinh ra */}
              <div ref={containerRef} className="z-10 cursor-crosshair touch-none" />
            </div>

            {/* Thông số nét & trạng thái */}
            <div className="mt-2 text-center">
              {error ? (
                <p className="text-[13px] text-red-600 font-medium">{error}</p>
              ) : totalStrokes !== null ? (
                <p className="text-[13px] text-[#64748B]">
                  Tổng cộng: <strong className="text-[#0F172A]">{totalStrokes}</strong> nét
                  {mode === "step" && (
                    <span> · Nét thứ: <strong className="text-[#1D4ED8]">{Math.min(currentStroke, totalStrokes)}</strong></span>
                  )}
                </p>
              ) : null}

              {mode === "quiz" && (
                <div className="mt-1">
                  {isQuizDone ? (
                    <span className="text-[13px] font-bold text-green-600">
                      🎉 Hoàn thành xuất sắc! Số lần viết sai: {quizMistakes}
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

          {/* CHUYỂN CHẾ ĐỘ: Hoạt hình / Từng nét / Tự viết */}
          <div className="flex items-center justify-center gap-1.5 p-1 bg-[#F1F5F9] rounded-xl border border-[#E2E8F0]">
            <button
              onClick={() => {
                setMode("animate");
                initWriter(selectedChar);
              }}
              className={`flex-1 py-1.5 rounded-lg text-[13px] font-semibold transition-all flex items-center justify-center gap-1.5 ${
                mode === "animate" ? "bg-white text-[#1D4ED8] shadow-2xs" : "text-[#64748B] hover:text-[#0F172A]"
              }`}
            >
              <Play className="w-3.5 h-3.5" />
              <span>Xem nét</span>
            </button>
            <button
              onClick={() => {
                setMode("step");
                initWriter(selectedChar);
              }}
              className={`flex-1 py-1.5 rounded-lg text-[13px] font-semibold transition-all flex items-center justify-center gap-1.5 ${
                mode === "step" ? "bg-white text-[#1D4ED8] shadow-2xs" : "text-[#64748B] hover:text-[#0F172A]"
              }`}
            >
              <SkipForward className="w-3.5 h-3.5" />
              <span>Từng nét</span>
            </button>
            <button
              onClick={handleStartQuiz}
              className={`flex-1 py-1.5 rounded-lg text-[13px] font-semibold transition-all flex items-center justify-center gap-1.5 ${
                mode === "quiz" ? "bg-white text-[#1D4ED8] shadow-2xs" : "text-[#64748B] hover:text-[#0F172A]"
              }`}
            >
              <Edit3 className="w-3.5 h-3.5" />
              <span>Tập viết</span>
            </button>
          </div>

          {/* CÁC NÚT ĐIỀU KHIỂN HÀNH ĐỘNG */}
          <div className="flex items-center justify-between gap-3 pt-1">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleSpeak(selectedChar)}
                className="p-2.5 rounded-xl border border-[#E2E8F0] hover:bg-[#F8FAFC] text-[#64748B] hover:text-[#1D4ED8] transition-colors"
                title="Phát âm"
              >
                <Volume2 className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => initWriter(selectedChar)}
                className="p-2.5 rounded-xl border border-[#E2E8F0] hover:bg-[#F8FAFC] text-[#64748B] hover:text-[#0F172A] transition-colors"
                title="Vẽ lại từ đầu"
              >
                <RotateCw className="w-4 h-4" />
              </button>
            </div>

            {mode === "animate" && (
              <div className="flex items-center gap-2">
                <select
                  value={speed}
                  onChange={(e) => setSpeed(Number(e.target.value))}
                  className="h-10 px-2 rounded-xl border border-[#E2E8F0] text-[13px] text-[#0F172A] bg-white outline-none"
                >
                  <option value={0.5}>0.5x Chậm</option>
                  <option value={1}>1.0x Thường</option>
                  <option value={1.5}>1.5x Nhanh</option>
                </select>
                <button
                  onClick={handlePlayAnimate}
                  disabled={isAnimating}
                  className="h-10 px-4 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-[13px] font-bold shadow-xs transition-colors flex items-center gap-1.5 disabled:opacity-50"
                >
                  <Play className="w-4 h-4" />
                  <span>Phát lại</span>
                </button>
              </div>
            )}

            {mode === "step" && (
              <button
                onClick={handleStepStroke}
                className="h-10 px-5 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-[13px] font-bold shadow-xs transition-colors flex items-center gap-1.5"
              >
                <SkipForward className="w-4 h-4" />
                <span>Nét tiếp theo</span>
              </button>
            )}

            {mode === "quiz" && (
              <button
                onClick={handleStartQuiz}
                className="h-10 px-5 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-[13px] font-bold shadow-xs transition-colors flex items-center gap-1.5"
              >
                <RotateCw className="w-4 h-4" />
                <span>Thử lại</span>
              </button>
            )}
          </div>
                </div>
      </div>
    </div>
  );
}