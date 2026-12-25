import React from "react";
import Link from "next/link";
import { BookOpen, Layers, Lock, Sparkles } from "lucide-react";
import type { FsrsProgress } from "@/server/actions/progress";
import type { DeckItem } from "./types";

interface SystemDeckCardProps {
  systemDeck: DeckItem | null;
  progress: FsrsProgress | null;
}

export function SystemDeckCard({ systemDeck, progress }: SystemDeckCardProps) {
  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between">
        <span className="text-[12px] font-bold text-[#64748B] uppercase tracking-wider">
          Lộ trình chuẩn HSK 2.0 (Mặc định)
        </span>
        <span className="text-[12px] text-[#94A3B8]">Cấp độ 1/6</span>
      </div>

      {systemDeck && (
        <div className="bg-white rounded-2xl border border-[#BFDBFE] border-l-4 border-l-[#1D4ED8] p-6 lg:p-8 shadow-xs space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-1 rounded-md bg-[#EFF6FF] border border-[#BFDBFE] text-[#1D4ED8] text-[12px] font-bold flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" />
                HSK 1
              </span>
              <span className="px-2.5 py-1 rounded-md bg-[#F1F5F9] text-[#64748B] text-[12px] font-medium flex items-center gap-1">
                <Lock className="w-3 h-3" />
                Mặc định • Chỉ đọc
              </span>
            </div>
            <span className="text-[13px] font-medium text-[#64748B]">
              150 từ vựng cốt lõi
            </span>
          </div>

          <div>
            <h2 className="text-xl lg:text-2xl font-bold text-[#0F172A]">
              {systemDeck.name}
            </h2>
            <p className="text-[14px] text-[#64748B] mt-1">
              {systemDeck.description || "150 từ vựng cốt lõi tiếng Trung HSK cấp 1 chuẩn quốc tế."}
            </p>
          </div>

          {/* Thanh tiến độ FSRS */}
          <div className="space-y-2 pt-1">
            <div className="flex items-center justify-between text-[13px]">
              <span className="text-[#64748B]">
                Tiến độ:{" "}
                <strong className="text-[#0F172A]">
                  {progress?.learnedCount || 0}/{progress?.totalWords || 150} từ
                </strong>
              </span>
              <span className="text-[#1D4ED8] font-semibold">
                {progress?.percentLearned || 0}%
              </span>
            </div>
            <div className="w-full h-2 rounded-full bg-[#E2E8F0] overflow-hidden flex">
              <div
                className="bg-[#15803D] h-full transition-all duration-500"
                style={{ width: `${progress?.percentMastered || 0}%` }}
                title={`Đã thuộc: ${progress?.masteredCount || 0} từ`}
              />
              <div
                className="bg-[#1D4ED8] h-full transition-all duration-500"
                style={{
                  width: `${Math.max(
                    0,
                    (progress?.percentLearned || 0) - (progress?.percentMastered || 0)
                  )}%`,
                }}
                title={`Đang học: ${(progress?.learnedCount || 0) - (progress?.masteredCount || 0)} từ`}
              />
            </div>
          </div>

          {/* Nút hành động */}
          <div className="flex flex-col sm:flex-row items-center gap-3 pt-2">
            <Link
              href="/review"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-[14px] font-semibold shadow-xs transition-colors"
            >
              <Layers className="w-4 h-4" />
              <span>Bắt đầu ôn tập</span>
            </Link>
            <Link
              href={`/decks/${systemDeck.id}`}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-white hover:bg-[#F8FAFC] text-[#0F172A] border border-[#CBD5E1] text-[14px] font-medium transition-colors"
            >
              <BookOpen className="w-4 h-4 text-[#64748B]" />
              <span>Xem danh sách 150 từ</span>
            </Link>
          </div>
        </div>
      )}
    </section>
  );
}
