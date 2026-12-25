"use client";

import Link from "next/link";
import { RotateCcw, Trophy } from "lucide-react";
import { fillBlankFeedback } from "@/core/practice/fill-blank";

export function FillBlankSummary({
  score,
  total,
  onRestart,
}: {
  score: number;
  total: number;
  onRestart: () => void;
}) {
  const percent = total > 0 ? Math.round((score / total) * 100) : 0;

  return (
    <div className="max-w-lg mx-auto py-12 px-4 text-center space-y-6 animate-in fade-in duration-300">
      <div className="w-20 h-20 rounded-3xl bg-[#EFF6FF] text-[#1D4ED8] border-2 border-[#BFDBFE] flex items-center justify-center mx-auto shadow-sm">
        <Trophy className="w-10 h-10 text-amber-500" />
      </div>

      <div className="space-y-2">
        <span className="text-[12px] font-bold text-[#1D4ED8] uppercase tracking-wider bg-[#EFF6FF] px-3 py-1 rounded-full border border-[#BFDBFE]">
          Hoàn thành vòng luyện tập
        </span>
        <h2 className="text-3xl font-extrabold text-[#0F172A]">Kết quả của bạn</h2>
        <p className="text-[15px] text-[#64748B] max-w-sm mx-auto leading-relaxed">
          {fillBlankFeedback(score, total)}
        </p>
      </div>

      <div className="bg-white p-6 rounded-3xl border border-[#E2E8F0] shadow-sm grid grid-cols-2 gap-4">
        <div className="p-4 rounded-2xl bg-[#F8FAFC] border border-[#E2E8F0]">
          <div className="text-[12px] text-[#64748B] font-medium">Số câu đúng</div>
          <div className="text-3xl font-black text-[#1D4ED8] mt-1">
            {score} / {total}
          </div>
        </div>
        <div className="p-4 rounded-2xl bg-[#F8FAFC] border border-[#E2E8F0]">
          <div className="text-[12px] text-[#64748B] font-medium">Độ chính xác</div>
          <div className="text-3xl font-black text-[#16A34A] mt-1">{percent}%</div>
        </div>
      </div>

      <div className="space-y-3 pt-2">
        <button
          onClick={onRestart}
          className="w-full py-4 rounded-2xl bg-[#1D4ED8] hover:bg-[#1E40AF] text-white font-bold text-[15px] shadow-sm transition-all flex items-center justify-center gap-2 cursor-pointer"
        >
          <RotateCcw className="w-4 h-4" />
          <span>Luyện tiếp 10 câu mới</span>
        </button>

        <Link
          href="/practice"
          className="w-full py-3.5 rounded-2xl bg-white hover:bg-[#F8FAFC] text-[#475569] font-semibold text-[14px] border border-[#CBD5E1] transition-all flex items-center justify-center gap-2"
        >
          Về Trung tâm Luyện tập
        </Link>
      </div>
    </div>
  );
}
