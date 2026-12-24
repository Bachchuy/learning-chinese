"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Volume2,
  RotateCcw,
  CheckCircle2,
  XCircle,
  Sparkles,
  Trophy,
  Loader2,
  ArrowRight,
  Eye,
  EyeOff,
  Undo2,
  Lightbulb,
} from "lucide-react";

import {
  getSentenceExercisesAction,
  type SentenceToken,
} from "@/server/actions/practice";
import type { GrammarAnalysisResult } from "@/core/grammar";

export interface SentenceExercise {
  id: number;
  targetHanzi: string;
  targetClean: string;
  pinyin: string;
  meaningVi: string;
  coreWordHanzi: string;
  coreWordPinyin: string;
  tokens: SentenceToken[];
  correctTokens: string[];
  grammar?: GrammarAnalysisResult;
}

export default function SentenceReorderingPage() {
  const [exercises, setExercises] = useState<SentenceExercise[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isLoading, setIsLoading] = useState(true);

  // Trạng thái các từ được chọn và các từ còn lại trong kho
  const [selectedTokens, setSelectedTokens] = useState<SentenceToken[]>([]);
  const [availableTokens, setAvailableTokens] = useState<SentenceToken[]>([]);

  // Trạng thái chấm điểm câu hiện tại
  const [status, setStatus] = useState<"idle" | "correct" | "wrong">("idle");
  const [score, setScore] = useState(0);
  const [isCompleted, setIsCompleted] = useState(false);
  const [showHint, setShowHint] = useState(false);

  // Hàm phát âm tiếng Trung bằng Web Speech API
  const handleSpeak = useCallback((text: string) => {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = "zh-CN";
      utterance.rate = 0.85;
      window.speechSynthesis.speak(utterance);
    }
  }, []);

  // Tải danh sách bài tập từ Server
  const loadExercises = useCallback(async () => {
    setIsLoading(true);
    setIsCompleted(false);
    setCurrentIndex(0);
    setScore(0);
    setStatus("idle");
    setShowHint(false);

        try {
      const res = await getSentenceExercisesAction(10, 1);
      if (res.success && res.exercises && res.exercises.length > 0) {
        setExercises(res.exercises);
        setAvailableTokens([...res.exercises[0].tokens]);
        setSelectedTokens([]);
      }
    } catch (err) {
      console.error("Lỗi khi tải bài tập câu:", err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadExercises();
    }, 0);
    return () => clearTimeout(timer);
  }, [loadExercises]);

  const currentExercise = exercises[currentIndex];

    // Khi chọn 1 token từ kho từ bên dưới đưa lên khu vực ghép
  const handleSelectToken = (token: SentenceToken) => {
    if (status === "correct") return; // Đã đúng thì không cho sửa nữa

    // Phát âm từ khi chọn
    handleSpeak(token.text);
    
    setAvailableTokens((prev) => prev.filter((t) => t.id !== token.id));
    setSelectedTokens((prev) => [...prev, token]);
    if (status === "wrong") setStatus("idle");
  };

  // Khi bấm vào 1 token trên khu vực ghép để trả lại kho từ
  const handleDeselectToken = (token: SentenceToken) => {
    if (status === "correct") return;

    // Phát âm từ khi gỡ
    handleSpeak(token.text);

    setSelectedTokens((prev) => prev.filter((t) => t.id !== token.id));
    setAvailableTokens((prev) => [...prev, token]);
    if (status === "wrong") setStatus("idle");
  };

  // Đặt lại toàn bộ từ về kho
  const handleResetCurrent = () => {
    if (!currentExercise || status === "correct") return;
    setSelectedTokens([]);
    setAvailableTokens([...currentExercise.tokens]);
    setStatus("idle");
  };

  // Rút lại từ vừa chọn gần nhất (Undo)
  const handleUndo = () => {
    if (selectedTokens.length === 0 || status === "correct") return;
    const last = selectedTokens[selectedTokens.length - 1];
    setSelectedTokens((prev) => prev.slice(0, prev.length - 1));
    setAvailableTokens((prev) => [...prev, last]);
    if (status === "wrong") setStatus("idle");
  };

  // Kiểm tra đáp án
  const handleCheckAnswer = () => {
    if (!currentExercise || selectedTokens.length === 0) return;

    const userText = selectedTokens.map((t) => t.text).join("");
    const isCorrect = userText === currentExercise.targetClean;

    if (isCorrect) {
      setStatus("correct");
      setScore((prev) => prev + 1);
      handleSpeak(currentExercise.targetHanzi);
    } else {
      setStatus("wrong");
    }
  };

  // Chuyển sang câu tiếp theo
  const handleNextQuestion = () => {
    if (currentIndex + 1 < exercises.length) {
      const nextIdx = currentIndex + 1;
      setCurrentIndex(nextIdx);
      setSelectedTokens([]);
      setAvailableTokens([...exercises[nextIdx].tokens]);
      setStatus("idle");
      setShowHint(false);
    } else {
      setIsCompleted(true);
    }
  };

  // Phím tắt Enter để kiểm tra hoặc qua câu
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      ) {
        return;
      }

      if (e.key === "Enter") {
        e.preventDefault();
        if (status === "correct" || status === "wrong") {
          handleNextQuestion();
        } else if (selectedTokens.length > 0) {
          handleCheckAnswer();
        }
      } else if (e.key === "Backspace" && status === "idle") {
        handleUndo();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  });

  // MÀN HÌNH ĐANG TẢI
  if (isLoading) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center space-y-4">
        <Loader2 className="w-8 h-8 text-[#1D4ED8] animate-spin" />
        <p className="text-[14px] text-[#64748B]">Đang chuẩn bị bộ câu đố HSK 1...</p>
      </div>
    );
  }

  // MÀN HÌNH HOÀN THÀNH TOÀN BỘ 10 CÂU
  if (isCompleted) {
    const percent = Math.round((score / exercises.length) * 100);
    let feedback = "Cố lên! Hãy luyện thêm để quen với trật tự câu tiếng Trung nhé! 💪";
    if (percent === 100) {
      feedback = "Xuất sắc tuyệt đối! Bạn nắm trật tự ngữ pháp HSK 1 cực kỳ chuẩn xác! 🌟";
    } else if (percent >= 70) {
      feedback = "Rất tốt! Phản xạ cấu trúc câu tiếng Trung của bạn rất vững! 👏";
    }

    return (
      <div className="max-w-lg mx-auto py-12 px-4 text-center space-y-6 animate-in fade-in duration-300">
        <div className="w-20 h-20 rounded-3xl bg-[#EFF6FF] text-[#1D4ED8] border-2 border-[#BFDBFE] flex items-center justify-center mx-auto shadow-sm">
          <Trophy className="w-10 h-10 text-amber-500" />
        </div>

        <div className="space-y-2">
          <span className="text-[12px] font-bold text-[#1D4ED8] uppercase tracking-wider bg-[#EFF6FF] px-3 py-1 rounded-full border border-[#BFDBFE]">
            Hoàn thành vòng luyện tập
          </span>
          <h2 className="text-3xl font-extrabold text-[#0F172A]">
            Kết quả của bạn
          </h2>
          <p className="text-[15px] text-[#64748B] max-w-sm mx-auto leading-relaxed">
            {feedback}
          </p>
        </div>

        {/* Khối điểm số */}
        <div className="bg-white p-6 rounded-3xl border border-[#E2E8F0] shadow-sm grid grid-cols-2 gap-4">
          <div className="p-4 rounded-2xl bg-[#F8FAFC] border border-[#E2E8F0]">
            <div className="text-[12px] text-[#64748B] font-medium">Số câu đúng</div>
            <div className="text-3xl font-black text-[#1D4ED8] mt-1">
              {score} / {exercises.length}
            </div>
          </div>
          <div className="p-4 rounded-2xl bg-[#F8FAFC] border border-[#E2E8F0]">
            <div className="text-[12px] text-[#64748B] font-medium">Độ chính xác</div>
            <div className="text-3xl font-black text-[#16A34A] mt-1">
              {percent}%
            </div>
          </div>
        </div>

        {/* Nút hành động */}
        <div className="space-y-3 pt-2">
          <button
            onClick={loadExercises}
            className="w-full py-4 rounded-2xl bg-[#1D4ED8] hover:bg-[#1E40AF] text-white font-bold text-[15px] shadow-sm transition-all flex items-center justify-center gap-2 cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Luyện tiếp 10 câu mới</span>
          </button>

          <Link
            href="/practice"
            className="w-full py-3.5 rounded-2xl bg-white hover:bg-[#F8FAFC] text-[#475569] font-semibold text-[14px] border border-[#CBD5E1] transition-all flex items-center justify-center gap-2"
          >
            Về Trung tâm Luyện tập
          </Link>
        </div>
      </div>
    );
  }

  if (!currentExercise) return null;

  const progressPercent = Math.round(((currentIndex + 1) / exercises.length) * 100);

  return (
    <div className="max-w-2xl mx-auto space-y-6 pb-12 animate-in fade-in duration-200">
      {/* 1. HEADER & THANH TIẾN ĐỘ */}
      <div className="flex items-center justify-between gap-4">
        <Link
          href="/practice"
          className="p-2 -ml-2 rounded-xl text-[#64748B] hover:text-[#0F172A] hover:bg-[#F1F5F9] transition-colors"
          title="Quay lại Trung tâm luyện tập"
        >
          <ArrowLeft className="w-5 h-5" />
        </Link>

        {/* Thanh tiến độ */}
        <div className="flex-1 space-y-1.5">
          <div className="flex items-center justify-between text-[12px] font-semibold text-[#64748B]">
            <span>Ghép câu HSK 1</span>
            <span>
              Câu {currentIndex + 1} / {exercises.length}
            </span>
          </div>
          <div className="w-full h-2 bg-[#E2E8F0] rounded-full overflow-hidden">
            <div
              className="h-full bg-[#1D4ED8] transition-all duration-300 rounded-full"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>

        {/* Điểm tích lũy */}
        <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#F0FDF4] border border-[#BBF7D0] text-[#16A34A] text-[12px] font-bold">
          <Sparkles className="w-3.5 h-3.5" />
          <span>{score} điểm</span>
        </div>
      </div>

      {/* 2. ĐỀ BÀI (NGHĨA TIẾNG VIỆT & TỪ KHÓA) */}
      <div className="bg-white rounded-3xl border border-[#E2E8F0] p-6 sm:p-8 shadow-sm space-y-4">
        <div className="flex items-center justify-between text-[12px] text-[#64748B]">
          <span className="font-semibold uppercase tracking-wider text-[#1D4ED8] bg-[#EFF6FF] px-2.5 py-1 rounded-md border border-[#BFDBFE]">
            Dịch câu sau sang tiếng Trung:
          </span>

          <div className="flex items-center gap-2">
            {/* Nút bật/tắt gợi ý pinyin */}
            <button
              onClick={() => setShowHint(!showHint)}
              className="flex items-center gap-1 px-2.5 py-1 rounded-lg text-[12px] font-medium text-[#64748B] hover:text-[#0F172A] hover:bg-[#F1F5F9] transition-colors cursor-pointer"
              title="Xem trước Pinyin gợi ý"
            >
              {showHint ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              <span>{showHint ? "Ẩn Pinyin" : "Gợi ý Pinyin"}</span>
            </button>

            {/* Nút nghe phát âm mẫu */}
            <button
              onClick={() => handleSpeak(currentExercise.targetHanzi)}
              className="p-1.5 rounded-lg bg-[#EFF6FF] text-[#1D4ED8] hover:bg-[#1D4ED8] hover:text-white transition-colors cursor-pointer"
              title="Nghe câu mẫu"
            >
              <Volume2 className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Nghĩa Tiếng Việt */}
        <h3 className="text-xl sm:text-2xl font-bold text-[#0F172A] leading-relaxed">
          &ldquo;{currentExercise.meaningVi}&rdquo;
        </h3>

        {/* Gợi ý Pinyin nếu người dùng bấm xem */}
        {showHint && (
          <div className="p-3 rounded-xl bg-[#F8FAFC] border border-[#CBD5E1] text-[14px] text-[#1D4ED8] font-medium animate-in fade-in duration-150">
            💡 Gợi ý Pinyin: <span>{currentExercise.pinyin}</span>
          </div>
        )}
      </div>

      {/* 3. KHU VỰC GHÉP CÂU (TARGET DROP ZONE) */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-[13px] font-medium text-[#64748B] px-1">
          <span>Câu của bạn:</span>
          {selectedTokens.length > 0 && status !== "correct" && (
            <div className="flex items-center gap-2">
              <button
                onClick={handleUndo}
                className="text-[12px] text-[#64748B] hover:text-[#0F172A] flex items-center gap-1 cursor-pointer"
                title="Rút lại từ vừa chọn (Phím Backspace)"
              >
                <Undo2 className="w-3.5 h-3.5" />
                <span>Rút lại</span>
              </button>
              <span>·</span>
              <button
                onClick={handleResetCurrent}
                className="text-[12px] text-[#DC2626] hover:underline cursor-pointer"
              >
                Đặt lại
              </button>
            </div>
          )}
        </div>

        {/* Vùng chứa các mảnh từ đã chọn */}
        <div
          className={`min-h-[110px] p-4 rounded-3xl border-2 transition-all flex flex-wrap items-center gap-2.5 ${
            status === "correct"
              ? "bg-[#F0FDF4] border-[#22C55E]"
              : status === "wrong"
              ? "bg-[#FEF2F2] border-[#EF4444]"
              : selectedTokens.length > 0
              ? "bg-white border-[#1D4ED8] shadow-xs"
              : "bg-[#F8FAFC] border-dashed border-[#CBD5E1]"
          }`}
        >
          {selectedTokens.length === 0 ? (
            <div className="w-full text-center text-[#94A3B8] text-[14px] py-4 select-none">
              Bấm vào các từ bên dưới để ghép thành câu hoàn chỉnh
            </div>
          ) : (
            selectedTokens.map((token, idx) => (
              <button
                key={token.id}
                onClick={() => handleDeselectToken(token)}
                className={`px-4 py-2.5 rounded-2xl font-bold text-[18px] sm:text-[20px] shadow-xs transition-all cursor-pointer select-none active:scale-95 animate-in zoom-in-95 duration-150 ${
                  status === "correct"
                    ? "bg-[#16A34A] text-white"
                    : status === "wrong"
                    ? "bg-[#DC2626] text-white"
                    : "bg-[#1D4ED8] text-white hover:bg-[#1E40AF]"
                }`}
                title="Bấm để đưa từ này về kho bên dưới"
              >
                <span>{token.text}</span>
                <span className="text-[10px] ml-1.5 opacity-60 font-mono">
                  #{idx + 1}
                </span>
              </button>
            ))
          )}
        </div>
      </div>

      {/* 4. KHO TỪ ĐỂ CHỌN (WORD BANK) */}
      <div className="space-y-2">
        <div className="text-[13px] font-medium text-[#64748B] px-1">
          Kho từ vựng (Bấm để chọn):
        </div>

        <div className="min-h-[90px] p-4 rounded-3xl bg-white border border-[#E2E8F0] flex flex-wrap items-center justify-center gap-3">
          {availableTokens.length === 0 ? (
            <div className="text-[13px] text-[#94A3B8] py-2 italic select-none">
              Đã đưa hết các từ lên câu ghép. Bấm nút &ldquo;Kiểm tra&rdquo; bên dưới!
            </div>
          ) : (
            availableTokens.map((token) => (
              <button
                key={token.id}
                onClick={() => handleSelectToken(token)}
                className="px-4 py-3 rounded-2xl bg-[#F8FAFC] hover:bg-[#EFF6FF] text-[#0F172A] hover:text-[#1D4ED8] font-bold text-[18px] sm:text-[20px] border-2 border-[#CBD5E1] hover:border-[#1D4ED8] shadow-xs active:scale-95 transition-all cursor-pointer select-none"
              >
                {token.text}
              </button>
            ))
          )}
        </div>
      </div>

      {/* 5. PHẢN HỒI KẾT QUẢ KHI CHECK */}
      {status === "correct" && (
        <div className="p-5 rounded-2xl bg-[#F0FDF4] border-2 border-[#86EFAC] text-[#15803D] space-y-2.5 animate-in fade-in zoom-in-95 duration-150">
          <div className="flex items-center gap-2 font-bold text-[16px]">
            <CheckCircle2 className="w-5 h-5 text-[#16A34A]" />
            <span>Chính xác tuyệt vời!</span>
          </div>
          <div className="text-[16px] font-bold text-[#0F172A]">
            {currentExercise.targetHanzi}
          </div>
          <div className="text-[13px] text-[#16A34A]">
            {currentExercise.pinyin}
          </div>

          {/* GHI CHÚ NGỮ PHÁP TINH TẾ & THÂN THIỆN */}
          {currentExercise.grammar && (
            <div className="pt-3 mt-2 border-t border-[#86EFAC]/60 space-y-2 text-left">
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#DCFCE7] text-[#15803D] border border-[#BBF7D0]">
                  <Lightbulb className="w-3.5 h-3.5 text-[#16A34A]" />
                  <span>Điểm ngữ pháp</span>
                </span>
                <span className="text-[13px] font-bold text-[#0F172A]">
                  {currentExercise.grammar.title}
                </span>
              </div>

              <div className="bg-white/90 rounded-2xl p-3.5 border border-[#BBF7D0] space-y-1.5 shadow-2xs">
                <div className="text-[13px] text-[#1D4ED8] flex items-center gap-1.5 flex-wrap">
                  <span className="text-[#64748B] text-[12px] font-medium">Mẫu câu:</span>
                  <span className="font-bold tracking-wide">{currentExercise.grammar.formula}</span>
                </div>
                <p className="text-[13px] text-[#334155] leading-relaxed">
                  {currentExercise.grammar.explanation}
                </p>
              </div>
            </div>
          )}
        </div>
      )}

      {status === "wrong" && (
        <div className="p-5 rounded-2xl bg-[#FEF2F2] border-2 border-[#FCA5A5] text-[#991B1B] space-y-2.5 animate-in fade-in zoom-in-95 duration-150">
          <div className="flex items-center gap-2 font-bold text-[16px]">
            <XCircle className="w-5 h-5 text-[#DC2626]" />
            <span>Chưa chính xác! Thứ tự câu đúng là:</span>
          </div>
          <div className="text-[16px] font-bold text-[#0F172A]">
            {currentExercise.targetHanzi}
          </div>
          <div className="text-[13px] text-[#1D4ED8]">
            {currentExercise.pinyin}
          </div>

          {/* GHI CHÚ NGỮ PHÁP TINH TẾ & THÂN THIỆN */}
          {currentExercise.grammar && (
            <div className="pt-3 mt-2 border-t border-[#FCA5A5]/60 space-y-2 text-left">
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#FEE2E2] text-[#B91C1C] border border-[#FECACA]">
                  <Lightbulb className="w-3.5 h-3.5 text-[#DC2626]" />
                  <span>Điểm ngữ pháp</span>
                </span>
                <span className="text-[13px] font-bold text-[#0F172A]">
                  {currentExercise.grammar.title}
                </span>
              </div>

              <div className="bg-white/90 rounded-2xl p-3.5 border border-[#FECACA] space-y-1.5 shadow-2xs">
                <div className="text-[13px] text-[#1D4ED8] flex items-center gap-1.5 flex-wrap">
                  <span className="text-[#64748B] text-[12px] font-medium">Mẫu câu:</span>
                  <span className="font-bold tracking-wide">{currentExercise.grammar.formula}</span>
                </div>
                <p className="text-[13px] text-[#334155] leading-relaxed">
                  {currentExercise.grammar.explanation}
                </p>
              </div>
            </div>
          )}
        </div>
      )}

      {/* 6. THANH ĐIỀU KHIỂN NÚT HÀNH ĐỘNG DƯỚI ĐÁY */}
      <div className="pt-2">
        {status === "idle" ? (
          <button
            onClick={handleCheckAnswer}
            disabled={selectedTokens.length === 0}
            className="w-full py-4 rounded-2xl bg-[#1D4ED8] hover:bg-[#1E40AF] disabled:bg-[#E2E8F0] disabled:text-[#94A3B8] disabled:cursor-not-allowed text-white font-bold text-[16px] shadow-xs transition-all flex items-center justify-center gap-2 cursor-pointer"
          >
            <span>Kiểm tra (Phím Enter)</span>
          </button>
        ) : (
          <button
            onClick={handleNextQuestion}
            className={`w-full py-4 rounded-2xl text-white font-bold text-[16px] shadow-sm transition-all flex items-center justify-center gap-2 cursor-pointer ${
              status === "correct"
                ? "bg-[#16A34A] hover:bg-[#15803D]"
                : "bg-[#DC2626] hover:bg-[#B91C1C]"
            }`}
          >
            <span>
              {currentIndex + 1 < exercises.length ? "Câu tiếp theo" : "Xem kết quả"} (Phím Enter)
            </span>
            <ArrowRight className="w-5 h-5" />
          </button>
        )}
      </div>
    </div>
  );
}
