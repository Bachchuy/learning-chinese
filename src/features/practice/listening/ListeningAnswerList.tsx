"use client";

import { CheckCircle2, Volume2, XCircle } from "lucide-react";
import type { ListeningExercise } from "@/server/actions/practice";
import type { ListeningStatus } from "./useListeningPractice";

const OPTION_LABELS = ["A", "B", "C", "D"];

export function ListeningAnswerList({
  exercise,
  selectedOptionId,
  status,
  onSelectOption,
}: {
  exercise: ListeningExercise;
  selectedOptionId: number | null;
  status: ListeningStatus;
  onSelectOption: (optionId: number) => void;
}) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
      {exercise.options.map((option, idx) => {
        const isSelected = selectedOptionId === option.id;
        const isCorrect = option.id === exercise.targetWord.id;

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
            onClick={() => onSelectOption(option.id)}
            disabled={status !== "idle"}
            className={`p-5 rounded-2xl border-2 transition-all flex items-center justify-between text-left cursor-pointer ${cardStyle}`}
          >
            <div className="flex items-center gap-3.5 min-w-0">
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
                <div className="text-2xl font-bold tracking-tight">{option.hanzi}</div>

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

            {status !== "idle" && (
              <div className="text-[13px] font-medium text-right max-w-[120px] truncate opacity-90 animate-in fade-in duration-150">
                {option.meaningVi}
              </div>
            )}
          </button>
        );
      })}
    </div>
  );
}

export function ListeningExplanation({
  exercise,
  status,
  playbackSpeed,
  onSpeak,
}: {
  exercise: ListeningExercise;
  status: ListeningStatus;
  playbackSpeed: 0.75 | 1.0;
  onSpeak: (text: string, rate?: number) => void;
}) {
  if (status === "idle") return null;

  return (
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

            <button
              onClick={() => onSpeak(exercise.targetWord.hanzi, playbackSpeed)}
              className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-[#CBD5E1] text-[12px] font-medium text-[#0F172A] hover:bg-[#F8FAFC] transition-colors cursor-pointer"
            >
              <Volume2 className="w-3.5 h-3.5" />
              <span>Nghe lại</span>
            </button>
          </div>

          <div className="bg-white/80 rounded-xl p-3 border border-black/5 flex items-baseline gap-2 flex-wrap">
            <span className="text-xl font-bold text-[#0F172A]">
              {exercise.targetWord.hanzi}
            </span>
            <span className="text-[14px] font-semibold text-[#1D4ED8]">
              {exercise.targetWord.pinyin}
            </span>
            <span className="text-[12px] font-bold text-[#0369A1] bg-[#EFF6FF] px-1.5 py-0.5 rounded border border-[#BFDBFE]">
              [{exercise.targetWord.hanviet}]
            </span>
            <span className="text-[14px] text-[#475569]">
              ➔ {exercise.targetWord.meaningVi}
            </span>
          </div>

          {exercise.exampleSentence && (
            <div className="text-[13px] text-[#475569] pt-1">
              <div className="flex items-center gap-1.5 font-medium">
                <span>Ví dụ:</span>
                <strong className="text-[#0F172A]">
                  {exercise.exampleSentence.hanzi}
                </strong>
                <button
                  onClick={() =>
                    onSpeak(exercise.exampleSentence?.hanzi || "", playbackSpeed)
                  }
                  className="text-[#1D4ED8] hover:opacity-80 p-0.5 cursor-pointer"
                  title="Nghe câu ví dụ"
                >
                  <Volume2 className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="text-[#64748B] text-[12px] mt-0.5">
                {exercise.exampleSentence.pinyin} — &ldquo;
                {exercise.exampleSentence.meaningVi}&rdquo;
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
