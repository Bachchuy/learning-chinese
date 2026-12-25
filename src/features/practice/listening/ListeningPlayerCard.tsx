"use client";

import Link from "next/link";
import { ArrowLeft, Gauge, Headphones, Volume2 } from "lucide-react";
import type { ListeningExercise } from "@/server/actions/practice";

export function ListeningPlayerCard({
  exercise,
  currentIndex,
  total,
  score,
  playbackSpeed,
  isPlaying,
  onToggleSpeed,
  onSpeak,
}: {
  exercise: ListeningExercise;
  currentIndex: number;
  total: number;
  score: number;
  playbackSpeed: 0.75 | 1.0;
  isPlaying: boolean;
  onToggleSpeed: () => void;
  onSpeak: (text: string, rate?: number) => void;
}) {
  return (
    <>
      <div className="flex items-center justify-between gap-4">
        <Link
          href="/practice"
          className="inline-flex items-center gap-2 text-[14px] font-medium text-[#64748B] hover:text-[#0F172A] transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Thoát</span>
        </Link>

        <div className="flex-1 max-w-xs">
          <div className="flex justify-between text-[12px] font-semibold text-[#64748B] mb-1.5">
            <span>
              Câu {currentIndex + 1} / {total}
            </span>
            <span className="text-[#1D4ED8]">Đúng: {score}</span>
          </div>
          <div className="w-full bg-[#E2E8F0] h-2 rounded-full overflow-hidden">
            <div
              className="bg-[#1D4ED8] h-full transition-all duration-300 rounded-full"
              style={{ width: `${((currentIndex + 1) / total) * 100}%` }}
            />
          </div>
        </div>

        <button
          onClick={onToggleSpeed}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[12px] font-semibold transition-colors cursor-pointer border ${
            playbackSpeed === 0.75
              ? "bg-[#EFF6FF] text-[#1D4ED8] border-[#BFDBFE]"
              : "bg-white text-[#475569] border-[#E2E8F0] hover:bg-[#F8FAFC]"
          }`}
          title="Thay đổi tốc độ đọc"
        >
          <Gauge className="w-3.5 h-3.5" />
          <span>{playbackSpeed === 1.0 ? "Chuẩn 1.0x" : "Chậm 0.75x"}</span>
        </button>
      </div>

      <div className="bg-white rounded-3xl border border-[#E2E8F0] p-8 shadow-xs text-center space-y-5">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#EFF6FF] border border-[#BFDBFE] text-[#1D4ED8] text-[12px] font-semibold">
          <Headphones className="w-3.5 h-3.5" />
          <span>Nghe và chọn Hán tự đúng</span>
        </div>

        <div className="flex justify-center py-4">
          <button
            onClick={() => onSpeak(exercise.targetWord.hanzi, playbackSpeed)}
            className={`w-24 h-24 rounded-full flex flex-col items-center justify-center gap-1.5 transition-all shadow-md cursor-pointer group ${
              isPlaying
                ? "bg-[#1D4ED8] text-white scale-105 ring-8 ring-[#BFDBFE]"
                : "bg-linear-to-b from-[#EFF6FF] to-[#DBEAFE] text-[#1D4ED8] border-2 border-[#BFDBFE] hover:bg-[#1D4ED8] hover:text-white hover:scale-105"
            }`}
            title="Bấm để nghe lại (hoặc phím Space / R)"
          >
            <Volume2
              className={`w-8 h-8 ${isPlaying ? "animate-pulse" : "group-hover:scale-110"} transition-transform`}
            />
            <span className="text-[11px] font-bold uppercase tracking-wider">
              {isPlaying ? "Đang đọc..." : "Nghe lại"}
            </span>
          </button>
        </div>

        <p className="text-[13px] text-[#94A3B8] italic">
          💡 Nhấn phím{" "}
          <kbd className="px-1.5 py-0.5 rounded bg-[#F1F5F9] border border-[#CBD5E1] text-[11px] font-mono text-[#475569]">
            Space
          </kbd>{" "}
          hoặc{" "}
          <kbd className="px-1.5 py-0.5 rounded bg-[#F1F5F9] border border-[#CBD5E1] text-[11px] font-mono text-[#475569]">
            R
          </kbd>{" "}
          để nghe lại bất cứ lúc nào
        </p>
      </div>
    </>
  );
}
