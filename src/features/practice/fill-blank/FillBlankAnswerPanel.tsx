"use client";

import { ArrowRight, CheckCircle2, XCircle } from "lucide-react";
import type { FillBlankExercise } from "@/server/actions/practice";
import type { FillBlankStatus } from "./useFillBlankPractice";

const OPTION_LABELS = ["A", "B", "C", "D"];

export function FillBlankAnswerPanel({
  exercise,
  currentIndex,
  total,
  selectedOptionId,
  status,
  onSelectOption,
  onCheck,
  onNext,
}: {
  exercise: FillBlankExercise;
  currentIndex: number;
  total: number;
  selectedOptionId: number | null;
  status: FillBlankStatus;
  onSelectOption: (optionId: number) => void;
  onCheck: () => void;
  onNext: () => void;
}) {
  return (
    <>
      <div className="space-y-2">
        <div className="flex items-center justify-between text-[13px] font-medium text-[#64748B] px-1">
          <span>Chọn đáp án đúng (Bấm chuột hoặc phím 1-4):</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {exercise.options.map((option, idx) => {
            const isSelected = selectedOptionId === option.id;
            const isCorrectOption = option.id === exercise.correctOptionId;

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
                onClick={() => onSelectOption(option.id)}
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
                    <div className="text-2xl font-bold tracking-tight">{option.hanzi}</div>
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

      {status === "correct" && (
        <div className="p-5 rounded-2xl bg-[#F0FDF4] border-2 border-[#86EFAC] text-[#15803D] space-y-2 animate-in fade-in zoom-in-95 duration-150">
          <div className="flex items-center gap-2 font-bold text-[16px]">
            <CheckCircle2 className="w-5 h-5 text-[#16A34A]" />
            <span>Chính xác! Câu hoàn chỉnh:</span>
          </div>
          <div className="text-[17px] font-bold text-[#0F172A]">{exercise.fullSentence}</div>
          <div className="text-[13px] text-[#16A34A]">{exercise.pinyin}</div>
        </div>
      )}

      {status === "wrong" && (
        <div className="p-5 rounded-2xl bg-[#FEF2F2] border-2 border-[#FCA5A5] text-[#991B1B] space-y-2 animate-in fade-in zoom-in-95 duration-150">
          <div className="flex items-center gap-2 font-bold text-[16px]">
            <XCircle className="w-5 h-5 text-[#DC2626]" />
            <span>Chưa chính xác! Đáp án đúng là:</span>
          </div>
          <div className="text-[16px] font-bold text-[#0F172A]">
            {exercise.correctWord.hanzi} ({exercise.correctWord.pinyin}) —{" "}
            {exercise.correctWord.meaningVi}
          </div>
          <div className="text-[14px] text-[#475569]">
            Câu hoàn chỉnh: <strong>{exercise.fullSentence}</strong>
          </div>
        </div>
      )}

      <div className="pt-2">
        {status === "idle" ? (
          <button
            onClick={onCheck}
            disabled={selectedOptionId === null}
            className="w-full py-4 rounded-2xl bg-[#1D4ED8] hover:bg-[#1E40AF] disabled:bg-[#E2E8F0] disabled:text-[#94A3B8] disabled:cursor-not-allowed text-white font-bold text-[16px] shadow-xs transition-all flex items-center justify-center gap-2 cursor-pointer"
          >
            <span>Kiểm tra đáp án (Phím Enter)</span>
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
    </>
  );
}
