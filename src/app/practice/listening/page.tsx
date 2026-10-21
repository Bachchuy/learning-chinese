"use client";

import React, { useState, useEffect, useCallback, useRef } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Volume2,
  RotateCcw,
  CheckCircle2,
  XCircle,
  Trophy,
  Loader2,
  ArrowRight,
  Headphones,
  Gauge,
} from "lucide-react";

import {
  getListeningExercisesAction,
  type ListeningExercise,
} from "@/server/actions/practice";

const OPTION_LABELS = ["A", "B", "C", "D"];

export default function ListeningPracticePage() {
  const [exercises, setExercises] = useState<ListeningExercise[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isLoading, setIsLoading] = useState(true);

  // Trạng thái câu hiện tại
  const [selectedOptionId, setSelectedOptionId] = useState<number | null>(null);
  const [status, setStatus] = useState<"idle" | "correct" | "wrong">("idle");
  const [score, setScore] = useState(0);
  const [isCompleted, setIsCompleted] = useState(false);
  const [playbackSpeed, setPlaybackSpeed] = useState<0.75 | 1.0>(1.0);
  const [isPlaying, setIsPlaying] = useState(false);

  const currentExercise = exercises[currentIndex];

  // Phát âm tiếng Trung bằng Web Speech API
  const handleSpeak = useCallback(
    (text: string, rate: number = playbackSpeed) => {
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.lang = "zh-CN";
        utterance.rate = rate;

        utterance.onstart = () => setIsPlaying(true);
        utterance.onend = () => setIsPlaying(false);
        utterance.onerror = () => setIsPlaying(false);

        window.speechSynthesis.speak(utterance);
      }
    },
    [playbackSpeed]
  );

  // Tự động phát âm khi sang câu mới
  const hasSpokenRef = useRef<number | null>(null);
  useEffect(() => {
    if (currentExercise && hasSpokenRef.current !== currentExercise.id) {
      hasSpokenRef.current = currentExercise.id;
      const timer = setTimeout(() => {
        handleSpeak(currentExercise.targetWord.hanzi, playbackSpeed);
      }, 300);
      return () => clearTimeout(timer);
    }
  }, [currentExercise, handleSpeak, playbackSpeed]);

  // Nạp bài tập từ server
  const loadExercises = useCallback(async () => {
    setIsLoading(true);
    setIsCompleted(false);
    setCurrentIndex(0);
    setScore(0);
    setStatus("idle");
    setSelectedOptionId(null);
    hasSpokenRef.current = null;

    try {
      const res = await getListeningExercisesAction(10, 1);
      if (res.success && res.exercises && res.exercises.length > 0) {
        setExercises(res.exercises);
      }
    } catch (err) {
      console.error("Lỗi khi tải bài tập luyện nghe:", err);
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

  // Chọn 1 đáp án
  const handleSelectOption = (optId: number) => {
    if (status !== "idle") return;
    setSelectedOptionId(optId);
  };

  // Kiểm tra đáp án
  const handleCheck = () => {
    if (!currentExercise || selectedOptionId === null || status !== "idle") return;

    const isCorrect = selectedOptionId === currentExercise.targetWord.id;
    if (isCorrect) {
      setStatus("correct");
      setScore((prev) => prev + 1);
    } else {
      setStatus("wrong");
    }

    // Phát lại âm thanh từ đúng khi đã kiểm tra
    handleSpeak(currentExercise.targetWord.hanzi, playbackSpeed);
  };

  // Chuyển sang câu tiếp theo
  const handleNext = () => {
    if (currentIndex + 1 < exercises.length) {
      setCurrentIndex((prev) => prev + 1);
      setSelectedOptionId(null);
      setStatus("idle");
    } else {
      setIsCompleted(true);
    }
  };

  // Lắng nghe phím tắt (1, 2, 3, 4, Enter, Space, R)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      ) {
        return;
      }

      // Phím Space hoặc R để nghe lại
      if ((e.code === "Space" || e.key.toLowerCase() === "r") && currentExercise) {
        e.preventDefault();
        handleSpeak(currentExercise.targetWord.hanzi, playbackSpeed);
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
      <div className="flex flex-col items-center justify-center min-h-[400px] gap-3">
        <Loader2 className="w-8 h-8 text-[#1D4ED8] animate-spin" />
        <p className="text-[14px] text-[#64748B]">Đang chuẩn bị bài tập luyện nghe...</p>
      </div>
    );
  }

  // MÀN HÌNH HOÀN THÀNH
  if (isCompleted) {
    const percentage = Math.round((score / exercises.length) * 100);

    return (
      <div className="max-w-xl mx-auto py-12 px-4 animate-in fade-in duration-200">
        <div className="bg-white rounded-3xl border border-[#E2E8F0] p-8 sm:p-10 text-center shadow-lg space-y-6">
          <div className="w-20 h-20 rounded-full bg-[#EFF6FF] border-2 border-[#BFDBFE] text-[#1D4ED8] flex items-center justify-center mx-auto shadow-sm">
            <Trophy className="w-10 h-10 animate-bounce" />
          </div>

          <div className="space-y-2">
            <h2 className="text-2xl font-bold text-[#0F172A]">
              Hoàn thành bài Luyện nghe!
            </h2>
            <p className="text-[#64748B] text-[15px]">
              Bạn đã hoàn thành 10 câu nhận diện âm thanh HSK 1
            </p>
          </div>

          <div className="bg-[#F8FAFC] rounded-2xl p-6 border border-[#E2E8F0] grid grid-cols-2 gap-4">
            <div>
              <div className="text-[13px] text-[#64748B] font-medium">Số câu đúng</div>
              <div className="text-3xl font-extrabold text-[#1D4ED8] mt-1">
                {score} / {exercises.length}
              </div>
            </div>
            <div>
              <div className="text-[13px] text-[#64748B] font-medium">Độ chính xác</div>
              <div className="text-3xl font-extrabold text-[#15803D] mt-1">
                {percentage}%
              </div>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 pt-2">
            <button
              onClick={loadExercises}
              className="flex-1 py-3 px-5 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] text-white font-semibold text-[14px] flex items-center justify-center gap-2 transition-colors cursor-pointer shadow-sm"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Luyện tập lại lượt mới</span>
            </button>
            <Link
              href="/practice"
              className="py-3 px-5 rounded-xl bg-white hover:bg-[#F8FAFC] text-[#0F172A] border border-[#CBD5E1] font-medium text-[14px] flex items-center justify-center transition-colors"
            >
              Về Trung tâm luyện tập
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (!currentExercise) return null;

  return (
    <div className="max-w-2xl mx-auto space-y-6 pb-12 animate-in fade-in duration-150">
      {/* 1. TOP BAR: BACK & TIẾN TRÌNH */}
      <div className="flex items-center justify-between gap-4">
        <Link
          href="/practice"
          className="inline-flex items-center gap-2 text-[14px] font-medium text-[#64748B] hover:text-[#0F172A] transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Thoát</span>
        </Link>

        {/* Thanh tiến độ */}
        <div className="flex-1 max-w-xs">
          <div className="flex justify-between text-[12px] font-semibold text-[#64748B] mb-1.5">
            <span>Câu {currentIndex + 1} / {exercises.length}</span>
            <span className="text-[#1D4ED8]">Đúng: {score}</span>
          </div>
          <div className="w-full bg-[#E2E8F0] h-2 rounded-full overflow-hidden">
            <div
              className="bg-[#1D4ED8] h-full transition-all duration-300 rounded-full"
              style={{ width: `${((currentIndex + 1) / exercises.length) * 100}%` }}
            />
          </div>
        </div>

        {/* Tùy chỉnh tốc độ */}
        <button
          onClick={() =>
            setPlaybackSpeed((prev) => (prev === 1.0 ? 0.75 : 1.0))
          }
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[12px] font-semibold transition-colors cursor-pointer border ${
            playbackSpeed === 0.75
              ? "bg-[#EFF6FF] text-[#1D4ED8] border-[#BFDBFE]"
              : "bg-white text-[#475569] border-[#E2E8F0] hover:bg-[#F8FAFC]"
          }`}
          title="Thay đổi tốc độ đọc"
        >
          <Gauge className="w-3.5 h-3.5" />
          <span>{playbackSpeed === 1.0 ? "Chuẩn 1.0x" : "Chậm 0.75x"}</span>
        </button>
      </div>

      {/* 2. CARD PHÁT ÂM TRUNG TÂM */}
      <div className="bg-white rounded-3xl border border-[#E2E8F0] p-8 shadow-xs text-center space-y-5">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#EFF6FF] border border-[#BFDBFE] text-[#1D4ED8] text-[12px] font-semibold">
          <Headphones className="w-3.5 h-3.5" />
          <span>Nghe và chọn Hán tự đúng</span>
        </div>

        {/* Nút phát âm tròn lớn */}
        <div className="flex justify-center py-4">
          <button
            onClick={() => handleSpeak(currentExercise.targetWord.hanzi, playbackSpeed)}
            className={`w-24 h-24 rounded-full flex flex-col items-center justify-center gap-1.5 transition-all shadow-md cursor-pointer group ${
              isPlaying
                ? "bg-[#1D4ED8] text-white scale-105 ring-8 ring-[#BFDBFE]"
                : "bg-linear-to-b from-[#EFF6FF] to-[#DBEAFE] text-[#1D4ED8] border-2 border-[#BFDBFE] hover:bg-[#1D4ED8] hover:text-white hover:scale-105"
            }`}
            title="Bấm để nghe lại (hoặc phím Space / R)"
          >
            <Volume2 className={`w-8 h-8 ${isPlaying ? "animate-pulse" : "group-hover:scale-110"} transition-transform`} />
            <span className="text-[11px] font-bold uppercase tracking-wider">
              {isPlaying ? "Đang đọc..." : "Nghe lại"}
            </span>
          </button>
        </div>

        <p className="text-[13px] text-[#94A3B8] italic">
          💡 Nhấn phím <kbd className="px-1.5 py-0.5 rounded bg-[#F1F5F9] border border-[#CBD5E1] text-[11px] font-mono text-[#475569]">Space</kbd> hoặc <kbd className="px-1.5 py-0.5 rounded bg-[#F1F5F9] border border-[#CBD5E1] text-[11px] font-mono text-[#475569]">R</kbd> để nghe lại bất cứ lúc nào
        </p>
      </div>

      {/* 3. 4 PHƯƠNG ÁN LỰA CHỌN A, B, C, D */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        {currentExercise.options.map((option, idx) => {
          const isSelected = selectedOptionId === option.id;
          const isCorrect = option.id === currentExercise.targetWord.id;

          // Xác định màu sắc theo trạng thái
          let cardStyle =
            "bg-white border-[#E2E8F0] text-[#0F172A] hover:border-[#BFDBFE] hover:bg-[#F8FAFC]";

          if (status === "idle" && isSelected) {
            cardStyle = "bg-[#EFF6FF] border-[#1D4ED8] text-[#1D4ED8] shadow-xs";
          } else if (status !== "idle") {
            if (isCorrect) {
              cardStyle = "bg-[#F0FDF4] border-[#16A34A] text-[#16A34A] shadow-xs";
            } else if (isSelected && !isCorrect) {
              cardStyle = "bg-[#FEF2F2] border-[#DC2626] text-[#DC2626]";
            } else {
              cardStyle = "bg-white border-[#E2E8F0] opacity-50";
            }
          }

          return (
            <button
              key={option.id}
              onClick={() => handleSelectOption(option.id)}
              disabled={status !== "idle"}
              className={`p-5 rounded-2xl border-2 transition-all flex items-center justify-between text-left cursor-pointer ${cardStyle}`}
            >
              <div className="flex items-center gap-3.5 min-w-0">
                {/* Badge A, B, C, D */}
                <div
                  className={`w-8 h-8 rounded-xl flex items-center justify-center font-bold text-[13px] shrink-0 border ${
                    isSelected
                      ? "bg-[#1D4ED8] text-white border-[#1D4ED8]"
                      : "bg-[#F1F5F9] text-[#64748B] border-[#E2E8F0]"
                  }`}
                >
                  {OPTION_LABELS[idx]}
                </div>

                <div className="min-w-0">
                  {/* CHỮ HÁN TO RÕ RÀNG */}
                  <div className="text-2xl font-bold tracking-tight">{option.hanzi}</div>

                  {/* THÔNG TIN CHI TIẾT (CHỈ BUNG SAU KHI KIỂM TRA ĐÁP ÁN) */}
                  {status !== "idle" && (
                    <div className="text-[12px] opacity-85 mt-1 flex items-center gap-1.5 flex-wrap animate-in fade-in duration-150">
                      <span className="font-semibold">{option.pinyin}</span>
                      <span className="text-[#0369A1] font-bold uppercase text-[10px] bg-[#F0F9FF] px-1 rounded">
                        [{option.hanviet}]
                      </span>
                    </div>
                  )}
                </div>
              </div>

              {/* DỊCH NGHĨA TIẾNG VIỆT (CHỈ HIỆN SAU KHI KIỂM TRA) */}
              {status !== "idle" && (
                <div className="text-[13px] font-medium text-right max-w-[120px] truncate opacity-90 animate-in fade-in duration-150">
                  {option.meaningVi}
                </div>
              )}
            </button>
          );
        })}
      </div>

      {/* 4. HỘP GIẢI THÍCH CHI TIẾT SAU KHI KIỂM TRA */}
      {status !== "idle" && (
        <div
          className={`p-5 rounded-2xl border animate-in fade-in duration-200 ${
            status === "correct"
              ? "bg-[#F0FDF4] border-[#BBF7D0]"
              : "bg-[#FEF2F2] border-[#FECACA]"
          }`}
        >
          <div className="flex items-start gap-3">
            {status === "correct" ? (
              <CheckCircle2 className="w-5 h-5 text-[#16A34A] shrink-0 mt-0.5" />
            ) : (
              <XCircle className="w-5 h-5 text-[#DC2626] shrink-0 mt-0.5" />
            )}

            <div className="space-y-2 flex-1">
              <div className="flex items-center justify-between">
                <div className="text-[15px] font-bold">
                  {status === "correct" ? (
                    <span className="text-[#16A34A]">Chính xác! Làm rất tốt!</span>
                  ) : (
                    <span className="text-[#DC2626]">Chưa đúng rồi!</span>
                  )}
                </div>

                {/* Nút phát âm lại từ đúng */}
                <button
                  onClick={() => handleSpeak(currentExercise.targetWord.hanzi, playbackSpeed)}
                  className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-[#CBD5E1] text-[12px] font-medium text-[#0F172A] hover:bg-[#F8FAFC] transition-colors cursor-pointer"
                >
                  <Volume2 className="w-3.5 h-3.5" />
                  <span>Nghe lại</span>
                </button>
              </div>

              {/* Chi tiết từ vựng đúng */}
              <div className="bg-white/80 rounded-xl p-3 border border-black/5 flex items-baseline gap-2 flex-wrap">
                <span className="text-xl font-bold text-[#0F172A]">
                  {currentExercise.targetWord.hanzi}
                </span>
                <span className="text-[14px] font-semibold text-[#1D4ED8]">
                  {currentExercise.targetWord.pinyin}
                </span>
                <span className="text-[12px] font-bold text-[#0369A1] bg-[#EFF6FF] px-1.5 py-0.5 rounded border border-[#BFDBFE]">
                  [{currentExercise.targetWord.hanviet}]
                </span>
                <span className="text-[14px] text-[#475569]">
                  ➔ {currentExercise.targetWord.meaningVi}
                </span>
              </div>

              {/* Câu ví dụ ngữ cảnh (nếu có) */}
              {currentExercise.exampleSentence && (
                <div className="text-[13px] text-[#475569] pt-1">
                  <div className="flex items-center gap-1.5 font-medium">
                    <span>Ví dụ:</span>
                    <strong className="text-[#0F172A]">
                      {currentExercise.exampleSentence.hanzi}
                    </strong>
                    <button
                      onClick={() =>
                        handleSpeak(
                          currentExercise.exampleSentence?.hanzi || "",
                          playbackSpeed
                        )
                      }
                      className="text-[#1D4ED8] hover:opacity-80 p-0.5 cursor-pointer"
                      title="Nghe câu ví dụ"
                    >
                      <Volume2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div className="text-[#64748B] text-[12px] mt-0.5">
                    {currentExercise.exampleSentence.pinyin} — &ldquo;
                    {currentExercise.exampleSentence.meaningVi}&rdquo;
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* 5. NÚT ĐIỀU KHIỂN CHÍNH: KIỂM TRA / TIẾP TỤC */}
      <div className="pt-2">
        {status === "idle" ? (
          <button
            onClick={handleCheck}
            disabled={selectedOptionId === null}
            className={`w-full py-4 rounded-2xl font-bold text-[15px] flex items-center justify-center gap-2 transition-all shadow-sm ${
              selectedOptionId !== null
                ? "bg-[#1D4ED8] hover:bg-[#1E40AF] text-white cursor-pointer"
                : "bg-[#E2E8F0] text-[#94A3B8] cursor-not-allowed"
            }`}
          >
            <span>Kiểm tra đáp án</span>
            <span className="text-[12px] opacity-75 font-normal">(hoặc phím Enter)</span>
          </button>
        ) : (
          <button
            onClick={handleNext}
            className="w-full py-4 rounded-2xl bg-[#1D4ED8] hover:bg-[#1E40AF] text-white font-bold text-[15px] flex items-center justify-center gap-2 shadow-sm transition-all cursor-pointer"
          >
            <span>
              {currentIndex + 1 < exercises.length
                ? "Câu tiếp theo"
                : "Xem kết quả bài luyện nghe"}
            </span>
            <ArrowRight className="w-5 h-5" />
          </button>
        )}
      </div>
    </div>
  );
}
