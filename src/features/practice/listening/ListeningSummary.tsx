"use client";

import Link from "next/link";
import { RotateCcw, Trophy } from "lucide-react";
import { listeningAccuracy } from "@/core/practice/listening";

export function ListeningSummary({
  score,
  total,
  onRestart,
}: {
  score: number;
  total: number;
  onRestart: () => void;
}) {
  const percentage = listeningAccuracy(score, total);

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
              {score} / {total}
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
            onClick={onRestart}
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
