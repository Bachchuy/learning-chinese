"use client";

import { ArrowRight, CheckCircle2, Lightbulb, XCircle } from "lucide-react";
import type { SentenceExercise } from "@/server/actions/practice";
import type { SentenceBuilderStatus } from "./useSentencePractice";

export function SentenceFeedback({
  exercise,
  status,
}: {
  exercise: SentenceExercise;
  status: SentenceBuilderStatus;
}) {
  if (status === "idle") return null;

  const isCorrect = status === "correct";

  return (
    <>
      {isCorrect && (
        <div className="p-5 rounded-2xl bg-[#F0FDF4] border-2 border-[#86EFAC] text-[#15803D] space-y-2.5 animate-in fade-in zoom-in-95 duration-150">
          <div className="flex items-center gap-2 font-bold text-[16px]">
            <CheckCircle2 className="w-5 h-5 text-[#16A34A]" />
            <span>Chính xác tuyệt vời!</span>
          </div>
          <div className="text-[16px] font-bold text-[#0F172A]">{exercise.targetHanzi}</div>
          <div className="text-[13px] text-[#16A34A]">{exercise.pinyin}</div>

          {exercise.grammar && (
            <div className="pt-3 mt-2 border-t border-[#86EFAC]/60 space-y-2 text-left">
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#DCFCE7] text-[#15803D] border border-[#BBF7D0]">
                  <Lightbulb className="w-3.5 h-3.5 text-[#16A34A]" />
                  <span>Điểm ngữ pháp</span>
                </span>
                <span className="text-[13px] font-bold text-[#0F172A]">
                  {exercise.grammar.title}
                </span>
              </div>

              <div className="bg-white/90 rounded-2xl p-3.5 border border-[#BBF7D0] space-y-1.5 shadow-2xs">
                <div className="text-[13px] text-[#1D4ED8] flex items-center gap-1.5 flex-wrap">
                  <span className="text-[#64748B] text-[12px] font-medium">Mẫu câu:</span>
                  <span className="font-bold tracking-wide">{exercise.grammar.formula}</span>
                </div>
                <p className="text-[13px] text-[#334155] leading-relaxed">
                  {exercise.grammar.explanation}
                </p>
              </div>
            </div>
          )}
        </div>
      )}

      {!isCorrect && (
        <div className="p-5 rounded-2xl bg-[#FEF2F2] border-2 border-[#FCA5A5] text-[#991B1B] space-y-2.5 animate-in fade-in zoom-in-95 duration-150">
          <div className="flex items-center gap-2 font-bold text-[16px]">
            <XCircle className="w-5 h-5 text-[#DC2626]" />
            <span>Chưa chính xác! Thứ tự câu đúng là:</span>
          </div>
          <div className="text-[16px] font-bold text-[#0F172A]">{exercise.targetHanzi}</div>
          <div className="text-[13px] text-[#1D4ED8]">{exercise.pinyin}</div>

          {exercise.grammar && (
            <div className="pt-3 mt-2 border-t border-[#FCA5A5]/60 space-y-2 text-left">
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#FEE2E2] text-[#B91C1C] border border-[#FECACA]">
                  <Lightbulb className="w-3.5 h-3.5 text-[#DC2626]" />
                  <span>Điểm ngữ pháp</span>
                </span>
                <span className="text-[13px] font-bold text-[#0F172A]">
                  {exercise.grammar.title}
                </span>
              </div>

              <div className="bg-white/90 rounded-2xl p-3.5 border border-[#FECACA] space-y-1.5 shadow-2xs">
                <div className="text-[13px] text-[#1D4ED8] flex items-center gap-1.5 flex-wrap">
                  <span className="text-[#64748B] text-[12px] font-medium">Mẫu câu:</span>
                  <span className="font-bold tracking-wide">{exercise.grammar.formula}</span>
                </div>
                <p className="text-[13px] text-[#334155] leading-relaxed">
                  {exercise.grammar.explanation}
                </p>
              </div>
            </div>
          )}
        </div>
      )}
    </>
  );
}

export function SentenceActionBar({
  status,
  currentIndex,
  total,
  canCheck,
  onCheck,
  onNext,
}: {
  status: SentenceBuilderStatus;
  currentIndex: number;
  total: number;
  canCheck: boolean;
  onCheck: () => void;
  onNext: () => void;
}) {
  return (
    <div className="pt-2">
      {status === "idle" ? (
        <button
          onClick={onCheck}
          disabled={!canCheck}
          className="w-full py-4 rounded-2xl bg-[#1D4ED8] hover:bg-[#1E40AF] disabled:bg-[#E2E8F0] disabled:text-[#94A3B8] disabled:cursor-not-allowed text-white font-bold text-[16px] shadow-xs transition-all flex items-center justify-center gap-2 cursor-pointer"
        >
          <span>Kiểm tra (Phím Enter)</span>
        </button>
      ) : (
        <button
          onClick={onNext}
          className={`w-full py-4 rounded-2xl text-white font-bold text-[16px] shadow-sm transition-all flex items-center justify-center gap-2 cursor-pointer ${
            status === "correct"
              ? "bg-[#16A34A] hover:bg-[#15803D]"
              : "bg-[#DC2626] hover:bg-[#B91C1C]"
          }`}
        >
          <span>
            {currentIndex + 1 < total ? "Câu tiếp theo" : "Xem kết quả"} (Phím Enter)
          </span>
          <ArrowRight className="w-5 h-5" />
        </button>
      )}
    </div>
  );
}
