"use client";

import { ChevronRight } from "lucide-react";
import type { DictionarySearchMode } from "@/core/dictionary/search";

const FEATURED_WORDS = [
  {
    hanzi: "学习",
    pinyin: "xuéxí",
    hanviet: "Học tập",
    meaningVi: "Học tập, nghiên cứu",
    partsOfSpeech: "Động từ",
  },
  {
    hanzi: "朋友",
    pinyin: "péngyou",
    hanviet: "Bằng hữu",
    meaningVi: "Bạn bè, người quen",
    partsOfSpeech: "Danh từ",
  },
  {
    hanzi: "喜欢",
    pinyin: "xǐhuan",
    hanviet: "Hỷ hoan",
    meaningVi: "Thích, yêu thích",
    partsOfSpeech: "Động từ",
  },
  {
    hanzi: "时间",
    pinyin: "shíjiān",
    hanviet: "Thời gian",
    meaningVi: "Thời gian, giờ giấc",
    partsOfSpeech: "Danh từ",
  },
];

export function DictionaryDiscoverView({
  searchMode,
  onModeSelect,
  onSelectWord,
}: {
  searchMode: DictionarySearchMode;
  onModeSelect: (mode: DictionarySearchMode) => void;
  onSelectWord: (word: string) => void;
}) {
  return (
    <div className="space-y-8 pt-2">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <button
          type="button"
          onClick={() => onModeSelect("zh-vi")}
          className={`p-5 rounded-2xl bg-white border text-left transition-all hover:border-[#1D4ED8] hover:shadow-xs space-y-2 group ${
            searchMode === "zh-vi"
              ? "border-[#1D4ED8] ring-2 ring-[#1D4ED8]/10"
              : "border-[#E2E8F0]"
          }`}
        >
          <div className="flex items-center gap-2 text-[#1D4ED8]">
            <span className="text-lg">🇨🇳</span>
            <h3 className="font-bold text-[14px] text-[#0F172A] group-hover:text-[#1D4ED8]">
              Tra Trung ➔ Việt
            </h3>
          </div>
          <p className="text-[13px] text-[#64748B] leading-relaxed">
            Nhập chữ Hán (<code className="text-[#0F172A] font-semibold">你好</code>), Pinyin có số (
            <code className="text-[#0F172A] font-semibold">ni3 hao3</code>) hoặc Pinyin không dấu (
            <code className="text-[#0F172A] font-semibold">nihao</code>).
          </p>
        </button>

        <button
          type="button"
          onClick={() => onModeSelect("vi-zh")}
          className={`p-5 rounded-2xl bg-white border text-left transition-all hover:border-[#0369A1] hover:shadow-xs space-y-2 group ${
            searchMode === "vi-zh"
              ? "border-[#0369A1] ring-2 ring-[#0369A1]/10"
              : "border-[#E2E8F0]"
          }`}
        >
          <div className="flex items-center gap-2 text-[#0369A1]">
            <span className="text-lg">🇻🇳</span>
            <h3 className="font-bold text-[14px] text-[#0F172A] group-hover:text-[#0369A1]">
              Tra Việt ➔ Trung
            </h3>
          </div>
          <p className="text-[13px] text-[#64748B] leading-relaxed">
            Nhập tiếng Việt (
            <code className="text-[#0F172A] font-semibold">học sinh</code>,{" "}
            <code className="text-[#0F172A] font-semibold">xin chào</code>) hoặc âm Hán-Việt (
            <code className="text-[#0F172A] font-semibold">thời gian</code>,{" "}
            <code className="text-[#0F172A] font-semibold">bằng hữu</code>).
          </p>
        </button>
      </div>

      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-[#0F172A]">Khám phá từ vựng HSK 1</h2>
            <p className="text-[13px] text-[#64748B]">
              Bấm vào một từ để xem phát âm, nghĩa, ví dụ và nét viết
            </p>
          </div>
          <span className="px-2.5 py-1 rounded-full bg-[#EFF6FF] border border-[#BFDBFE] text-[#1D4ED8] text-[12px] font-bold">
            HSK 1
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {FEATURED_WORDS.map((item) => (
            <button
              key={item.hanzi}
              onClick={() => onSelectWord(item.hanzi)}
              className="p-5 rounded-2xl bg-white border border-[#E2E8F0] hover:border-[#1D4ED8] hover:shadow-xs transition-all text-left group flex items-start justify-between"
            >
              <div className="space-y-1.5">
                <div className="flex items-baseline gap-2.5">
                  <span className="text-2xl font-bold text-[#0F172A] group-hover:text-[#1D4ED8] transition-colors">
                    {item.hanzi}
                  </span>
                  <span className="text-[14px] text-[#1D4ED8] font-medium">{item.pinyin}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-[14px] font-bold text-[#0F172A]">{item.meaningVi}</span>
                  <span className="text-[11px] px-1.5 py-0.5 rounded bg-[#F0F9FF] text-[#0369A1] font-semibold uppercase">
                    {item.hanviet}
                  </span>
                </div>
                <p className="text-[12px] text-[#94A3B8]">{item.partsOfSpeech}</p>
              </div>
              <ChevronRight className="w-5 h-5 text-[#CBD5E1] group-hover:text-[#1D4ED8] group-hover:translate-x-1 transition-all" />
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
