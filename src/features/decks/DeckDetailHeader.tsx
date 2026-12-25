import React from "react";
import Link from "next/link";
import { ArrowLeft, Layers, Lock, Sparkles } from "lucide-react";
import type { FsrsProgress } from "@/server/actions/progress";
import type { DeckItem } from "./types";

interface DeckDetailHeaderProps {
  deck: DeckItem;
  wordCount: number;
  progress: FsrsProgress | null;
}

export function DeckDetailHeader({ deck, wordCount, progress }: DeckDetailHeaderProps) {
  return (
    <div className="space-y-4">
      <Link
        href="/decks"
        className="inline-flex items-center gap-2 text-[14px] font-medium text-[#64748B] hover:text-[#0F172A] transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Quay lại Bộ thẻ</span>
      </Link>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white rounded-2xl border border-[#E2E8F0] p-6 shadow-2xs">
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            {deck.isSystem && (
              <>
                <span className="px-2.5 py-0.5 rounded-md bg-[#EFF6FF] border border-[#BFDBFE] text-[#1D4ED8] text-[12px] font-bold flex items-center gap-1">
                  <Sparkles className="w-3.5 h-3.5" />
                  HSK 1
                </span>
                <span className="px-2.5 py-0.5 rounded-md bg-[#F1F5F9] text-[#64748B] text-[12px] font-medium flex items-center gap-1">
                  <Lock className="w-3 h-3" />
                  Chỉ đọc
                </span>
              </>
            )}
          </div>
          <h1 className="text-2xl font-bold text-[#0F172A]">{deck.name}</h1>
          <p className="text-[14px] text-[#64748B]">
            {wordCount} từ vựng cốt lõi • {deck.description || "Danh sách từ vựng chi tiết"}
          </p>

          {/* Thanh tiến độ FSRS của riêng bộ thẻ này */}
          {progress && progress.totalWords > 0 && (
            <div className="space-y-1.5 pt-2 max-w-sm">
              <div className="flex items-center justify-between text-[12px]">
                <span className="text-[#64748B]">
                  Tiến độ:{" "}
                  <strong className="text-[#0F172A]">
                    {progress.learnedCount}/{progress.totalWords} từ
                  </strong>
                </span>
                <span className="text-[#1D4ED8] font-bold">
                  {progress.percentLearned}%
                </span>
              </div>
              <div className="w-full h-2 rounded-full bg-[#E2E8F0] overflow-hidden flex">
                <div
                  className="bg-[#15803D] h-full transition-all duration-500"
                  style={{ width: `${progress.percentMastered}%` }}
                  title={`Đã thuộc: ${progress.masteredCount} từ`}
                />
                <div
                  className="bg-[#1D4ED8] h-full transition-all duration-500"
                  style={{
                    width: `${Math.max(
                      0,
                      progress.percentLearned - progress.percentMastered
                    )}%`,
                  }}
                  title={`Đang học: ${progress.learnedCount - progress.masteredCount} từ`}
                />
              </div>
            </div>
          )}
        </div>

        <Link
          href={`/review?deckId=${deck.id}`}
          className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] text-white font-semibold text-[14px] shadow-xs transition-colors self-start sm:self-auto"
        >
          <Layers className="w-4 h-4" />
          <span>Ôn tập bộ thẻ này</span>
        </Link>
      </div>
    </div>
  );
}
