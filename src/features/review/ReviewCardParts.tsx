"use client";

import Link from "next/link";
import { ArrowLeft, PenTool, RotateCw, Target, Volume2 } from "lucide-react";
import { HanziWriterView } from "@/components/HanziWriterView";
import type { ReviewQueueCardItem } from "./useReviewSession";

export function ReviewHeader({
  deckName,
  currentIndex,
  total,
  progressPercent,
  dailyLimit,
  todayNewCount,
  isCurrentNew,
  onOpenTargetModal,
}: {
  deckName: string;
  currentIndex: number;
  total: number;
  progressPercent: number;
  dailyLimit: number;
  todayNewCount: number;
  isCurrentNew: boolean;
  onOpenTargetModal: () => void;
}) {
  return (
    <div className="flex items-center justify-between gap-3 sm:gap-4 flex-wrap sm:flex-nowrap">
      <Link
        href="/decks"
        className="p-2 -ml-2 rounded-xl text-[#64748B] hover:text-[#0F172A] hover:bg-[#F1F5F9] transition-colors"
        title="Quay lại bộ thẻ"
      >
        <ArrowLeft className="w-5 h-5" />
      </Link>

      <div className="flex-1 min-w-[200px] space-y-1.5 order-3 sm:order-2 w-full sm:w-auto">
        <div className="flex items-center justify-between text-[12px] font-medium text-[#64748B]">
          <span className="truncate max-w-[180px]">{deckName}</span>
          <span>
            Thẻ {currentIndex + 1} / {total}
          </span>
        </div>
        <div className="w-full h-2 bg-[#E2E8F0] rounded-full overflow-hidden">
          <div
            className="h-full bg-[#1D4ED8] transition-all duration-300 rounded-full"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </div>

      <div className="flex items-center gap-2 order-2 sm:order-3 ml-auto">
        <button
          onClick={onOpenTargetModal}
          className="flex items-center gap-1.5 px-3 py-1 rounded-full text-[12px] font-semibold bg-[#F8FAFC] text-[#475569] border border-[#CBD5E1] hover:bg-[#F1F5F9] transition-all cursor-pointer"
          title="Đổi mục tiêu từ mới mỗi ngày"
        >
          <Target className="w-3.5 h-3.5 text-[#1D4ED8]" />
          <span>Mục tiêu: {dailyLimit} từ</span>
        </button>

        <div
          className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border ${
            isCurrentNew
              ? "bg-[#F0FDF4] text-[#15803D] border-[#BBF7D0]"
              : "bg-[#EFF6FF] text-[#1D4ED8] border-[#BFDBFE]"
          }`}
        >
          {isCurrentNew ? `Từ mới • Hôm nay ${todayNewCount}/${dailyLimit}` : "Đến hạn ôn"}
        </div>
      </div>
    </div>
  );
}

export function ReviewFlashcard({
  item,
  isRevealed,
  isWritingActive,
  onToggleWriting,
  onSpeak,
}: {
  item: ReviewQueueCardItem;
  isRevealed: boolean;
  isWritingActive: boolean;
  onToggleWriting: () => void;
  onSpeak: (text: string) => void;
}) {
  return (
    <div className="bg-white rounded-3xl border border-[#E2E8F0] shadow-sm overflow-hidden transition-all">
      <div className="p-8 sm:p-12 flex flex-col items-center justify-center min-h-[260px] text-center border-b border-[#F1F5F9]">
        <span className="text-6xl sm:text-7xl font-bold text-[#0F172A] tracking-tight leading-none mb-4 select-none">
          {item.word.hanzi}
        </span>

        <button
          onClick={() => onSpeak(item.word.hanzi)}
          className="p-3 rounded-full bg-[#EFF6FF] text-[#1D4ED8] hover:bg-[#1D4ED8] hover:text-white transition-all shadow-2xs"
          title="Nghe phát âm (Phím R)"
        >
          <Volume2 className="w-5 h-5" />
        </button>
      </div>

      {isRevealed ? (
        <div className="p-6 sm:p-8 space-y-6 bg-[#FAFAFA] animate-fadeIn">
          <div className="flex flex-wrap items-center justify-center gap-3 text-center">
            <span className="text-2xl font-bold text-[#1D4ED8]">{item.word.pinyin}</span>
            <span className="text-[#CBD5E1]">|</span>
            <span className="text-[15px] font-semibold text-[#0369A1] uppercase tracking-wider bg-[#E0F2FE] px-3 py-1 rounded-lg">
              Hán-Việt: {item.word.hanviet}
            </span>
            <button
              type="button"
              onClick={onToggleWriting}
              className={`px-3 py-1 rounded-lg text-[13px] font-semibold flex items-center gap-1.5 shadow-2xs transition-all cursor-pointer ${
                isWritingActive
                  ? "bg-[#1D4ED8] text-white border border-[#1D4ED8]"
                  : "bg-white hover:bg-[#EFF6FF] text-[#1D4ED8] border border-[#BFDBFE]"
              }`}
              title="Mở khu vực xem nét bút và tập viết trực tiếp"
            >
              <PenTool className="w-3.5 h-3.5" />
              <span>{isWritingActive ? "Đóng nét bút" : "Nét bút & Tập viết"}</span>
            </button>
          </div>

          {isWritingActive && (
            <div className="bg-white p-4 sm:p-6 rounded-2xl border border-[#CBD5E1] shadow-2xs animate-in fade-in duration-200">
              <HanziWriterView
                key={item.word.id}
                hanzi={item.word.hanzi}
                pinyin={item.word.pinyin}
                meaning={item.word.meaningVi}
              />
            </div>
          )}

          <div className="bg-white p-5 rounded-2xl border border-[#E2E8F0] text-center shadow-2xs">
            <p className="text-xl font-medium text-[#0F172A] leading-relaxed">
              {item.word.meaningVi}
            </p>
            {item.word.meaningEn && (
              <p className="text-[13px] text-[#64748B] italic mt-1">
                En: {item.word.meaningEn}
              </p>
            )}
          </div>

          {item.word.exampleHanzi && (
            <div className="bg-white p-4 rounded-2xl border border-[#E2E8F0] space-y-1 shadow-2xs">
              <p className="text-[16px] font-medium text-[#0F172A]">{item.word.exampleHanzi}</p>
              <p className="text-[13px] text-[#1D4ED8]">{item.word.examplePinyin}</p>
              <p className="text-[13px] text-[#64748B]">{item.word.exampleVi}</p>
            </div>
          )}
        </div>
      ) : (
        <div className="p-8 text-center text-[#94A3B8] text-[14px]">
          Nhấn{" "}
          <kbd className="px-2 py-1 bg-[#F1F5F9] border border-[#CBD5E1] rounded text-[#475569] font-mono text-[12px]">
            Space
          </kbd>{" "}
          hoặc nút bên dưới để xem đáp án
        </div>
      )}
    </div>
  );
}

export function ReviewGradeBar({
  isRevealed,
  isSubmitting,
  intervals,
  onReveal,
  onGrade,
}: {
  isRevealed: boolean;
  isSubmitting: boolean;
  intervals: { again: string; hard: string; good: string; easy: string } | null;
  onReveal: () => void;
  onGrade: (grade: 1 | 2 | 3 | 4) => void;
}) {
  if (!isRevealed) {
    return (
      <button
        onClick={onReveal}
        className="w-full py-4 rounded-2xl bg-[#1D4ED8] hover:bg-[#1E40AF] text-white font-bold text-[16px] shadow-sm transition-all flex items-center justify-center gap-2 cursor-pointer min-h-[52px]"
      >
        <RotateCw className="w-5 h-5" />
        <span>Hiện đáp án (Phím Space)</span>
      </button>
    );
  }

  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
      <button
        disabled={isSubmitting}
        onClick={() => onGrade(1)}
        className="flex flex-col items-center justify-center p-3 rounded-2xl bg-white border border-[#FECACA] hover:bg-[#FEF2F2] text-[#DC2626] transition-all shadow-2xs disabled:opacity-50 cursor-pointer min-h-[64px]"
      >
        <span className="text-[11px] font-semibold uppercase tracking-wider">{intervals?.again}</span>
        <span className="font-bold text-[15px]">Lại (Again)</span>
        <span className="text-[10px] text-[#94A3B8]">Phím 1</span>
      </button>

      <button
        disabled={isSubmitting}
        onClick={() => onGrade(2)}
        className="flex flex-col items-center justify-center p-3 rounded-2xl bg-white border border-[#FED7AA] hover:bg-[#FFF7ED] text-[#EA580C] transition-all shadow-2xs disabled:opacity-50 cursor-pointer min-h-[64px]"
      >
        <span className="text-[11px] font-semibold uppercase tracking-wider">{intervals?.hard}</span>
        <span className="font-bold text-[15px]">Khó (Hard)</span>
        <span className="text-[10px] text-[#94A3B8]">Phím 2</span>
      </button>

      <button
        disabled={isSubmitting}
        onClick={() => onGrade(3)}
        className="flex flex-col items-center justify-center p-3 rounded-2xl bg-white border border-[#BFDBFE] hover:bg-[#EFF6FF] text-[#1D4ED8] transition-all shadow-2xs disabled:opacity-50 cursor-pointer min-h-[64px]"
      >
        <span className="text-[11px] font-semibold uppercase tracking-wider">{intervals?.good}</span>
        <span className="font-bold text-[15px]">Tốt (Good)</span>
        <span className="text-[10px] text-[#94A3B8]">Phím 3</span>
      </button>

      <button
        disabled={isSubmitting}
        onClick={() => onGrade(4)}
        className="flex flex-col items-center justify-center p-3 rounded-2xl bg-white border border-[#BBF7D0] hover:bg-[#F0FDF4] text-[#16A34A] transition-all shadow-2xs disabled:opacity-50 cursor-pointer min-h-[64px]"
      >
        <span className="text-[11px] font-semibold uppercase tracking-wider">{intervals?.easy}</span>
        <span className="font-bold text-[15px]">Dễ (Easy)</span>
        <span className="text-[10px] text-[#94A3B8]">Phím 4</span>
      </button>
    </div>
  );
}
