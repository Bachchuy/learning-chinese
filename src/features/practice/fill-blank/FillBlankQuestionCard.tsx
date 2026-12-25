"use client";

import Link from "next/link";
import {
  ArrowLeft,
  Eye,
  EyeOff,
  Lightbulb,
  Sparkles,
  Volume2,
} from "lucide-react";
import type { FillBlankExercise, FillBlankOption } from "@/server/actions/practice";
import type { FillBlankStatus } from "./useFillBlankPractice";

export function FillBlankQuestionCard({
  exercise,
  currentIndex,
  total,
  score,
  selectedOption,
  status,
  showHint,
  showMeaningHint,
  onToggleHint,
  onToggleMeaningHint,
  onSpeak,
}: {
  exercise: FillBlankExercise;
  currentIndex: number;
  total: number;
  score: number;
  selectedOption: FillBlankOption | undefined;
  status: FillBlankStatus;
  showHint: boolean;
  showMeaningHint: boolean;
  onToggleHint: () => void;
  onToggleMeaningHint: () => void;
  onSpeak: (text: string) => void;
}) {
  const progressPercent = Math.round(((currentIndex + 1) / total) * 100);

  return (
    <>
      <div className="flex items-center justify-between gap-4">
        <Link
          href="/practice"
          className="p-2 -ml-2 rounded-xl text-[#64748B] hover:text-[#0F172A] hover:bg-[#F1F5F9] transition-colors"
          title="Quay lại Trung tâm luyện tập"
        >
          <ArrowLeft className="w-5 h-5" />
        </Link>

        <div className="flex-1 space-y-1.5">
          <div className="flex items-center justify-between text-[12px] font-semibold text-[#64748B]">
            <span>Điền từ khuyết HSK 1</span>
            <span>
              Câu {currentIndex + 1} / {total}
            </span>
          </div>
          <div className="w-full h-2 bg-[#E2E8F0] rounded-full overflow-hidden">
            <div
              className="h-full bg-[#1D4ED8] transition-all duration-300 rounded-full"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>

        <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#F0FDF4] border border-[#BBF7D0] text-[#16A34A] text-[12px] font-bold">
          <Sparkles className="w-3.5 h-3.5" />
          <span>{score} điểm</span>
        </div>
      </div>

      <div className="bg-white rounded-3xl border border-[#E2E8F0] p-6 sm:p-8 shadow-sm space-y-5">
        <div className="flex items-center justify-between text-[12px] text-[#64748B]">
          <span className="font-semibold uppercase tracking-wider text-[#1D4ED8] bg-[#EFF6FF] px-2.5 py-1 rounded-md border border-[#BFDBFE]">
            Chọn từ thích hợp điền vào chỗ trống:
          </span>

          <div className="flex items-center gap-2">
            <button
              onClick={onToggleHint}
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

            <button
              onClick={onToggleMeaningHint}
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

            <button
              onClick={() => onSpeak(exercise.fullSentence)}
              className="p-1.5 rounded-lg bg-[#EFF6FF] text-[#1D4ED8] hover:bg-[#1D4ED8] hover:text-white transition-colors cursor-pointer"
              title="Nghe phát âm cả câu"
            >
              <Volume2 className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="p-6 rounded-2xl bg-[#F8FAFC] border border-[#E2E8F0] flex flex-wrap items-center justify-center text-center text-2xl sm:text-3xl font-bold text-[#0F172A] leading-loose">
          <span>{exercise.prefixSentence}</span>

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

          <span>{exercise.suffixSentence}</span>
        </div>

        <div className="text-center min-h-[32px] flex flex-col items-center justify-center">
          {showMeaningHint || status !== "idle" ? (
            <p className="text-[16px] font-medium text-[#475569] animate-in fade-in duration-150">
              &ldquo;{exercise.meaningVi}&rdquo;
            </p>
          ) : (
            <p className="text-[13px] text-[#94A3B8] italic select-none">
              💡 Đọc hiểu ngữ cảnh câu tiếng Trung và chọn Hán tự thích hợp
            </p>
          )}

          {showHint && (
            <p className="text-[14px] text-[#1D4ED8] font-medium mt-1.5 animate-in fade-in duration-150">
              Pinyin: {exercise.pinyin}
            </p>
          )}
        </div>
      </div>
    </>
  );
}
