import React from "react";
import { Search, Trash2, Volume2, X } from "lucide-react";
import type { DeckWordItem } from "./types";

interface DeckWordListProps {
  isSystemDeck: boolean;
  totalWords: number;
  filteredWords: DeckWordItem[];
  searchFilter: string;
  onSearchChange: (value: string) => void;
  onSpeak: (text: string) => void;
  onRequestDeleteWord: (word: DeckWordItem) => void;
}

export function DeckWordList({
  isSystemDeck,
  totalWords,
  filteredWords,
  searchFilter,
  onSearchChange,
  onSpeak,
  onRequestDeleteWord,
}: DeckWordListProps) {
  return (
    <>
      {/* Thanh tìm kiếm từ vựng nội bộ */}
      <div className="relative">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-[#94A3B8]" />
        <input
          type="text"
          value={searchFilter}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder={`Tìm nhanh trong ${totalWords} từ (chữ Hán, Pinyin, Hán Việt, nghĩa)...`}
          className="w-full h-11 pl-11 pr-10 rounded-xl bg-white border border-[#CBD5E1] focus:border-[#1D4ED8] focus:ring-4 focus:ring-[#1D4ED8]/10 outline-none text-[14px] text-[#0F172A] placeholder:text-[#94A3B8] shadow-2xs transition-all"
        />
        {searchFilter && (
          <button
            onClick={() => onSearchChange("")}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-[#94A3B8] hover:text-[#0F172A]"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Danh sách từ vựng */}
      <div className="space-y-3">
        <div className="flex items-center justify-between text-[13px] text-[#64748B] px-1">
          <span>
            Hiển thị <strong>{filteredWords.length}</strong> / {totalWords} từ
          </span>
        </div>

        {filteredWords.length === 0 ? (
          <div className="p-12 text-center bg-white rounded-2xl border border-dashed border-[#CBD5E1] text-[#64748B]">
            Không tìm thấy từ nào khớp với &quot;{searchFilter}&quot;
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-[#E2E8F0] shadow-2xs divide-y divide-[#F1F5F9] overflow-hidden">
            {filteredWords.map((word) => (
              <div
                key={word.id}
                className="p-4 sm:p-5 hover:bg-[#F8FAFC] transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3 group"
              >
                {/* Cột trái: Chữ Hán, Pinyin, Phát âm */}
                <div className="flex items-center gap-4 min-w-[180px]">
                  <button
                    onClick={() => onSpeak(word.hanzi)}
                    className="p-2 rounded-full bg-[#EFF6FF] text-[#1D4ED8] hover:bg-[#1D4ED8] hover:text-white transition-all shadow-2xs"
                    title="Nghe phát âm"
                  >
                    <Volume2 className="w-4 h-4" />
                  </button>
                  <div>
                    <span className="text-2xl font-bold text-[#0F172A] tracking-tight block">
                      {word.hanzi}
                    </span>
                    <span className="text-[13px] text-[#1D4ED8] font-medium">
                      {word.pinyin}
                    </span>
                  </div>
                </div>

                {/* Cột giữa: Âm Hán Việt & Nghĩa tiếng Việt */}
                <div className="flex-1 space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-bold px-1.5 py-0.5 rounded bg-[#F0F9FF] text-[#0369A1] uppercase tracking-wide">
                      {word.hanviet}
                    </span>
                    {word.partsOfSpeech && (
                      <span className="text-[12px] text-[#94A3B8] italic">
                        ({word.partsOfSpeech})
                      </span>
                    )}
                  </div>
                  <p className="text-[14px] text-[#0F172A] font-medium">
                    {word.meaningVi}
                  </p>
                </div>

                {/* Cột phải: Câu ví dụ & Nút Xóa */}
                <div className="flex items-center gap-3 sm:self-center">
                  {word.exampleHanzi && (
                    <div className="sm:text-right text-[12px] text-[#64748B] max-w-xs space-y-0.5">
                      <p className="text-[#0F172A] font-medium line-clamp-1">{word.exampleHanzi}</p>
                      <p className="line-clamp-1">{word.exampleVi}</p>
                    </div>
                  )}

                  {!isSystemDeck && (
                    <button
                      type="button"
                      onClick={() => onRequestDeleteWord(word)}
                      className="p-2 rounded-lg text-[#94A3B8] hover:text-[#DC2626] hover:bg-[#FEF2F2] transition-colors cursor-pointer"
                      title="Xóa từ khỏi bộ thẻ"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </>
  );
}
