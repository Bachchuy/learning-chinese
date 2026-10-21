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
  Lightbulb,
} from "lucide-react";

import {
  getFillBlankExercisesAction,
  type FillBlankExercise,
  type FillBlankOption,
} from "@/server/actions/practice";

const OPTION_LABELS = ["A", "B", "C", "D"];

export default function FillInTheBlankPage() {
  const [exercises, setExercises] = useState<FillBlankExercise[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isLoading, setIsLoading] = useState(true);

  // Trạng thái câu hiện tại
  const [selectedOptionId, setSelectedOptionId] = useState<number | null>(null);
  const [status, setStatus] = useState<"idle" | "correct" | "wrong">("idle");
  const [score, setScore] = useState(0);
  const [isCompleted, setIsCompleted] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const [showMeaningHint, setShowMeaningHint] = useState(false);

  // Phát âm tiếng Trung
  const handleSpeak = useCallback((text: string) => {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = "zh-CN";
      utterance.rate = 0.85;
      window.speechSynthesis.speak(utterance);
    }
  }, []);

  // Nạp bài tập từ server
  const loadExercises = useCallback(async () => {
    setIsLoading(true);
    setIsCompleted(false);
    setCurrentIndex(0);
    setScore(0);
    setStatus("idle");
    setSelectedOptionId(null);
    setShowHint(false);
    setShowMeaningHint(false);

    try {
      const res = await getFillBlankExercisesAction(10, 1);
      if (res.success && res.exercises && res.exercises.length > 0) {
        setExercises(res.exercises);
      }
    } catch (err) {
      console.error("Lỗi khi tải bài tập điền từ:", err);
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
  const selectedOption: FillBlankOption | undefined = currentExercise?.options.find(
    (o) => o.id === selectedOptionId
  );

  // Xử lý chọn 1 đáp án
  const handleSelectOption = (optId: number) => {
    if (status !== "idle") return; // Không cho đổi đáp án khi đã kiểm tra
    setSelectedOptionId(optId);
  };

  // Kiểm tra đáp án
  const handleCheck = () => {
    if (!currentExercise || selectedOptionId === null || status !== "idle") return;

    const isCorrect = selectedOptionId === currentExercise.correctOptionId;
    if (isCorrect) {
      setStatus("correct");
      setScore((prev) => prev + 1);
      handleSpeak(currentExercise.fullSentence);
    } else {
      setStatus("wrong");
    }
  };

  // Sang câu tiếp theo
  const handleNext = () => {
    if (currentIndex + 1 < exercises.length) {
      setCurrentIndex((prev) => prev + 1);
      setSelectedOptionId(null);
      setStatus("idle");
      setShowHint(false);
      setShowMeaningHint(false);
    } else {
      setIsCompleted(true);
    }
  };

  // Lắng nghe phím tắt (1, 2, 3, 4, Enter)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      ) {
        return;
      }

      if (currentExercise && status === "idle") {
        if (e.key === "1" && currentExercise.options[0]) {
          handleSelectOption(currentExercise.options[0].id);
        } else if (e.key === "2" && currentExercise.options[1]) {
          handleSelectOption(currentExercise.options[1].id);
        } else if (e.key === "3" && currentExercise.options[2]) {
          handleSelectOption(currentExercise.options[2].id);
        } else if (e.key === "4" && currentExercise.options[3]) {
          handleSelectOption(currentExercise.options[3].id);
        }
      }

      if (e.key === "Enter") {
        e.preventDefault();
        if (status === "idle" && selectedOptionId !== null) {
          handleCheck();
        } else if (status === "correct" || status === "wrong") {
          handleNext();
        }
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
        <p className="text-[14px] text-[#64748B]">Đang chuẩn bị bộ câu đố điền từ HSK 1...</p>
      </div>
    );
  }

  // MÀN HÌNH TỔNG KẾT
  if (isCompleted) {
    const percent = Math.round((score / exercises.length) * 100);
    let feedback = "Hãy luyện tập thêm để làm quen với ngữ cảnh từ vựng HSK 1 nhé! 💪";
    if (percent === 100) {
      feedback = "Tuyệt đối chính xác! Trực giác từ vựng và ngữ cảnh của bạn xuất sắc! 🌟";
    } else if (percent >= 70) {
      feedback = "Rất tốt! Bạn nắm rất vững cách dùng từ trong câu tiếng Trung! 👏";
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
            <span>Điền từ khuyết HSK 1</span>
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

      {/* 2. CÂU HỎI ĐỤC LỖ & NGHĨA */}
      <div className="bg-white rounded-3xl border border-[#E2E8F0] p-6 sm:p-8 shadow-sm space-y-5">
        <div className="flex items-center justify-between text-[12px] text-[#64748B]">
          <span className="font-semibold uppercase tracking-wider text-[#1D4ED8] bg-[#EFF6FF] px-2.5 py-1 rounded-md border border-[#BFDBFE]">
            Chọn từ thích hợp điền vào chỗ trống:
          </span>

          <div className="flex items-center gap-2">
            {/* Gợi ý pinyin */}
            <button
              onClick={() => setShowHint(!showHint)}
              className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-[12px] font-medium transition-colors cursor-pointer ${
                showHint
                  ? "bg-[#EFF6FF] text-[#1D4ED8] border border-[#BFDBFE]"
                  : "text-[#64748B] hover:text-[#0F172A] hover:bg-[#F1F5F9]"
              }`}
              title="Xem gợi ý Pinyin"
            >
              {showHint ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              <span>{showHint ? "Ẩn Pinyin" : "Gợi ý Pinyin"}</span>
            </button>

            {/* Gợi ý nghĩa câu */}
            <button
              onClick={() => setShowMeaningHint(!showMeaningHint)}
              className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-[12px] font-medium transition-colors cursor-pointer ${
                showMeaningHint
                  ? "bg-[#EFF6FF] text-[#1D4ED8] border border-[#BFDBFE]"
                  : "text-[#64748B] hover:text-[#0F172A] hover:bg-[#F1F5F9]"
              }`}
              title="Xem gợi ý dịch nghĩa"
            >
              <Lightbulb className="w-3.5 h-3.5" />
              <span>{showMeaningHint ? "Ẩn nghĩa" : "Gợi ý nghĩa"}</span>
            </button>

            {/* Nút nghe câu */}
            <button
              onClick={() => handleSpeak(currentExercise.fullSentence)}
              className="p-1.5 rounded-lg bg-[#EFF6FF] text-[#1D4ED8] hover:bg-[#1D4ED8] hover:text-white transition-colors cursor-pointer"
              title="Nghe phát âm cả câu"
            >
              <Volume2 className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* KHỐI CÂU ĐỤC LỖ */}
        <div className="p-6 rounded-2xl bg-[#F8FAFC] border border-[#E2E8F0] flex flex-wrap items-center justify-center text-center text-2xl sm:text-3xl font-bold text-[#0F172A] leading-loose">
          <span>{currentExercise.prefixSentence}</span>

          {/* Ô CHỖ TRỐNG TƯƠNG TÁC */}
          <span
            className={`inline-flex items-center justify-center px-4 py-1 mx-2 rounded-2xl border-2 transition-all min-w-[90px] shadow-2xs ${
              status === "correct"
                ? "bg-[#DCFCE7] border-[#22C55E] text-[#15803D] animate-in zoom-in-95 duration-150"
                : status === "wrong"
                ? "bg-[#FEE2E2] border-[#EF4444] text-[#DC2626] animate-in zoom-in-95 duration-150"
                : selectedOption
                ? "bg-[#EFF6FF] border-[#1D4ED8] text-[#1D4ED8]"
                : "bg-white border-dashed border-[#94A3B8] text-[#94A3B8]"
            }`}
          >
            {selectedOption ? selectedOption.hanzi : "____"}
          </span>

          <span>{currentExercise.suffixSentence}</span>
        </div>

        {/* NGHĨA TIẾNG VIỆT (CHỈ HIỂN THỊ KHI BẬT GỢI Ý HOẶC SAU KHI ĐÃ TRẢ LỜI) */}
        <div className="text-center min-h-[32px] flex flex-col items-center justify-center">
          {showMeaningHint || status !== "idle" ? (
            <p className="text-[16px] font-medium text-[#475569] animate-in fade-in duration-150">
              &ldquo;{currentExercise.meaningVi}&rdquo;
            </p>
          ) : (
            <p className="text-[13px] text-[#94A3B8] italic select-none">
              💡 Đọc hiểu ngữ cảnh câu tiếng Trung và chọn Hán tự thích hợp
            </p>
          )}

          {showHint && (
            <p className="text-[14px] text-[#1D4ED8] font-medium mt-1.5 animate-in fade-in duration-150">
              Pinyin: {currentExercise.pinyin}
            </p>
          )}
        </div>
      </div>

      {/* 3. 4 LỰA CHỌN TRẮC NGHIỆM (A, B, C, D) */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-[13px] font-medium text-[#64748B] px-1">
          <span>Chọn đáp án đúng (Bấm chuột hoặc phím 1-4):</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {currentExercise.options.map((option, idx) => {
            const isSelected = selectedOptionId === option.id;
            const isCorrectOption = option.id === currentExercise.correctOptionId;

            let cardStyle =
              "bg-white border-[#E2E8F0] hover:border-[#1D4ED8] hover:bg-[#F8FAFC] text-[#0F172A]";
            let badgeStyle = "bg-[#F1F5F9] text-[#64748B]";

            if (status === "idle" && isSelected) {
              cardStyle =
                "bg-[#EFF6FF] border-[#1D4ED8] ring-2 ring-[#1D4ED8]/20 text-[#1D4ED8] shadow-xs";
              badgeStyle = "bg-[#1D4ED8] text-white";
            } else if (status === "correct" && isCorrectOption) {
              cardStyle = "bg-[#F0FDF4] border-[#22C55E] ring-2 ring-[#22C55E]/20 text-[#15803D]";
              badgeStyle = "bg-[#16A34A] text-white";
            } else if (status === "wrong") {
              if (isSelected) {
                cardStyle = "bg-[#FEF2F2] border-[#EF4444] text-[#DC2626]";
                badgeStyle = "bg-[#DC2626] text-white";
              } else if (isCorrectOption) {
                cardStyle =
                  "bg-[#F0FDF4] border-[#22C55E] ring-2 ring-[#22C55E]/30 text-[#15803D]";
                badgeStyle = "bg-[#16A34A] text-white";
              } else {
                cardStyle = "bg-white border-[#E2E8F0] opacity-50";
              }
            }

            return (
              <button
                key={option.id}
                onClick={() => handleSelectOption(option.id)}
                disabled={status !== "idle"}
                className={`p-4 rounded-2xl border-2 transition-all flex items-center justify-between cursor-pointer select-none text-left min-h-[72px] ${cardStyle}`}
              >
                <div className="flex items-center gap-3.5">
                  <div
                    className={`w-8 h-8 rounded-xl flex items-center justify-center font-bold text-[13px] shrink-0 transition-colors ${badgeStyle}`}
                  >
                    {OPTION_LABELS[idx]}
                  </div>

                  <div>
                    {/* CHỮ HÁN HIỂN THỊ TO RÕ RÀNG */}
                    <div className="text-2xl font-bold tracking-tight">{option.hanzi}</div>
                    
                    {/* CHỈ HIỆN PINYIN VÀ HÁN-VIỆT SAU KHI ĐÃ KIỂM TRA ĐÁP ÁN (TRÁNH SPOIL) */}
                    {status !== "idle" && (
                      <div className="text-[12px] opacity-85 mt-0.5 flex items-center gap-1.5 animate-in fade-in duration-150">
                        <span className="font-semibold">{option.pinyin}</span>
                        {option.hanviet && (
                          <span className="text-[#0369A1] font-semibold uppercase text-[10px] bg-[#F0F9FF] px-1 rounded">
                            {option.hanviet}
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {/* CHỈ HIỆN NGHĨA TIẾNG VIỆT SAU KHI ĐÃ KIỂM TRA ĐÁP ÁN */}
                {status !== "idle" && (
                  <div className="text-[13px] text-right max-w-[140px] truncate opacity-90 font-medium animate-in fade-in duration-150">
                    {option.meaningVi}
                  </div>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* 4. PHẢN HỒI KẾT QUẢ KHI KIỂM TRA */}
      {status === "correct" && (
        <div className="p-5 rounded-2xl bg-[#F0FDF4] border-2 border-[#86EFAC] text-[#15803D] space-y-2 animate-in fade-in zoom-in-95 duration-150">
          <div className="flex items-center gap-2 font-bold text-[16px]">
            <CheckCircle2 className="w-5 h-5 text-[#16A34A]" />
            <span>Chính xác! Câu hoàn chỉnh:</span>
          </div>
          <div className="text-[17px] font-bold text-[#0F172A]">
            {currentExercise.fullSentence}
          </div>
          <div className="text-[13px] text-[#16A34A]">
            {currentExercise.pinyin}
          </div>
        </div>
      )}

      {status === "wrong" && (
        <div className="p-5 rounded-2xl bg-[#FEF2F2] border-2 border-[#FCA5A5] text-[#991B1B] space-y-2 animate-in fade-in zoom-in-95 duration-150">
          <div className="flex items-center gap-2 font-bold text-[16px]">
            <XCircle className="w-5 h-5 text-[#DC2626]" />
            <span>Chưa chính xác! Đáp án đúng là:</span>
          </div>
          <div className="text-[16px] font-bold text-[#0F172A]">
            {currentExercise.correctWord.hanzi} ({currentExercise.correctWord.pinyin}) — {currentExercise.correctWord.meaningVi}
          </div>
          <div className="text-[14px] text-[#475569]">
            Câu hoàn chỉnh: <strong>{currentExercise.fullSentence}</strong>
          </div>
        </div>
      )}

      {/* 5. NÚT ĐIỀU KHIỂN HÀNH ĐỘNG */}
      <div className="pt-2">
        {status === "idle" ? (
          <button
            onClick={handleCheck}
            disabled={selectedOptionId === null}
            className="w-full py-4 rounded-2xl bg-[#1D4ED8] hover:bg-[#1E40AF] disabled:bg-[#E2E8F0] disabled:text-[#94A3B8] disabled:cursor-not-allowed text-white font-bold text-[16px] shadow-xs transition-all flex items-center justify-center gap-2 cursor-pointer"
          >
            <span>Kiểm tra đáp án (Phím Enter)</span>
          </button>
        ) : (
          <button
            onClick={handleNext}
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
