"use client";

import {
  ArrowLeft,
  Eye,
  EyeOff,
  Sparkles,
  Undo2,
  Volume2,
} from "lucide-react";
import Link from "next/link";
import type { SentenceExercise, SentenceToken } from "@/server/actions/practice";
import type { SentenceBuilderStatus } from "./useSentencePractice";

export function SentencePromptCard({
  exercise,
  currentIndex,
  total,
  score,
  showHint,
  onToggleHint,
  onSpeak,
}: {
  exercise: SentenceExercise;
  currentIndex: number;
  total: number;
  score: number;
  showHint: boolean;
  onToggleHint: () => void;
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
            <span>Ghép câu HSK 1</span>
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

      <div className="bg-white rounded-3xl border border-[#E2E8F0] p-6 sm:p-8 shadow-sm space-y-4">
        <div className="flex items-center justify-between text-[12px] text-[#64748B]">
          <span className="font-semibold uppercase tracking-wider text-[#1D4ED8] bg-[#EFF6FF] px-2.5 py-1 rounded-md border border-[#BFDBFE]">
            Dịch câu sau sang tiếng Trung:
          </span>

          <div className="flex items-center gap-2">
            <button
              onClick={onToggleHint}
              className="flex items-center gap-1 px-2.5 py-1 rounded-lg text-[12px] font-medium text-[#64748B] hover:text-[#0F172A] hover:bg-[#F1F5F9] transition-colors cursor-pointer"
              title="Xem trước Pinyin gợi ý"
            >
              {showHint ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              <span>{showHint ? "Ẩn Pinyin" : "Gợi ý Pinyin"}</span>
            </button>

            <button
              onClick={() => onSpeak(exercise.targetHanzi)}
              className="p-1.5 rounded-lg bg-[#EFF6FF] text-[#1D4ED8] hover:bg-[#1D4ED8] hover:text-white transition-colors cursor-pointer"
              title="Nghe câu mẫu"
            >
              <Volume2 className="w-4 h-4" />
            </button>
          </div>
        </div>

        <h3 className="text-xl sm:text-2xl font-bold text-[#0F172A] leading-relaxed">
          &ldquo;{exercise.meaningVi}&rdquo;
        </h3>

        {showHint && (
          <div className="p-3 rounded-xl bg-[#F8FAFC] border border-[#CBD5E1] text-[14px] text-[#1D4ED8] font-medium animate-in fade-in duration-150">
            💡 Gợi ý Pinyin: <span>{exercise.pinyin}</span>
          </div>
        )}
      </div>
    </>
  );
}

export function SentenceBuilderBoard({
  selectedTokens,
  availableTokens,
  status,
  onDeselectToken,
  onSelectToken,
  onReset,
  onUndo,
}: {
  selectedTokens: SentenceToken[];
  availableTokens: SentenceToken[];
  status: SentenceBuilderStatus;
  onDeselectToken: (token: SentenceToken) => void;
  onSelectToken: (token: SentenceToken) => void;
  onReset: () => void;
  onUndo: () => void;
}) {
  return (
    <>
      <div className="space-y-2">
        <div className="flex items-center justify-between text-[13px] font-medium text-[#64748B] px-1">
          <span>Câu của bạn:</span>
          {selectedTokens.length > 0 && status !== "correct" && (
            <div className="flex items-center gap-2">
              <button
                onClick={onUndo}
                className="text-[12px] text-[#64748B] hover:text-[#0F172A] flex items-center gap-1 cursor-pointer"
                title="Rút lại từ vừa chọn (Phím Backspace)"
              >
                <Undo2 className="w-3.5 h-3.5" />
                <span>Rút lại</span>
              </button>
              <span>·</span>
              <button
                onClick={onReset}
                className="text-[12px] text-[#DC2626] hover:underline cursor-pointer"
              >
                Đặt lại
              </button>
            </div>
          )}
        </div>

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
                onClick={() => onDeselectToken(token)}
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
                onClick={() => onSelectToken(token)}
                className="px-4 py-3 rounded-2xl bg-[#F8FAFC] hover:bg-[#EFF6FF] text-[#0F172A] hover:text-[#1D4ED8] font-bold text-[18px] sm:text-[20px] border-2 border-[#CBD5E1] hover:border-[#1D4ED8] shadow-xs active:scale-95 transition-all cursor-pointer select-none"
              >
                {token.text}
              </button>
            ))
          )}
        </div>
      </div>
    </>
  );
}
