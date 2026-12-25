"use client";

import {
  BookOpen,
  ChevronRight,
  FolderPlus,
  PenTool,
  Search,
  Sparkles,
  Volume2,
} from "lucide-react";
import { AddToDeckPopover } from "@/components/AddToDeckPopover";
import { HanziWriterView } from "@/components/HanziWriterView";
import type { DictionaryDetailTab, DictionaryWordItem } from "./useDictionarySearch";

export function DictionaryMasterDetail({
  query,
  isLoading,
  results,
  selectedWord,
  onSelectWord,
  detailTab,
  onDetailTabChange,
  isAddToDeckOpen,
  onToggleAddToDeck,
  onCloseAddToDeck,
  onSpeak,
}: {
  query: string;
  isLoading: boolean;
  results: DictionaryWordItem[];
  selectedWord: DictionaryWordItem | null;
  onSelectWord: (word: DictionaryWordItem) => void;
  detailTab: DictionaryDetailTab;
  onDetailTabChange: (tab: DictionaryDetailTab) => void;
  isAddToDeckOpen: boolean;
  onToggleAddToDeck: () => void;
  onCloseAddToDeck: () => void;
  onSpeak: (text: string) => void;
}) {
  if (query.trim() && !isLoading && results.length === 0) {
    return (
      <div className="p-12 text-center bg-white rounded-2xl border border-dashed border-[#CBD5E1] max-w-xl mx-auto space-y-3 mt-6">
        <p className="text-base font-semibold text-[#0F172A]">
          Không tìm thấy từ nào khớp với &quot;{query}&quot;
        </p>
        <p className="text-[13px] text-[#64748B]">
          Gợi ý: Thử kiểm tra lỗi chính tả, gõ Pinyin không dấu hoặc dùng bàn vẽ tay ✍️ để vẽ chữ.
        </p>
      </div>
    );
  }

  if (!query.trim()) return null;

  return (
    <div className="grid grid-cols-1 md:grid-cols-12 gap-6 min-h-[580px]">
      <div className="md:col-span-4 bg-white rounded-2xl border border-[#E2E8F0] overflow-hidden flex flex-col shadow-xs max-h-[700px]">
        <div className="p-3.5 border-b border-[#F1F5F9] bg-[#F8FAFC]">
          <span className="text-[12px] font-bold text-[#64748B] uppercase tracking-wider">
            Kết quả ({results.length})
          </span>
        </div>
        <div className="overflow-y-auto flex-1 divide-y divide-[#F1F5F9]">
          {results.map((item) => (
            <button
              key={item.id}
              onClick={() => onSelectWord(item)}
              className={`w-full text-left p-3.5 sm:p-4 hover:bg-[#F8FAFC] transition-colors flex items-center justify-between group ${
                selectedWord?.id === item.id ? "bg-[#EFF6FF] border-r-4 border-[#1D4ED8]" : ""
              }`}
            >
              <div className="space-y-1">
                <div className="flex items-baseline gap-2">
                  <span className="text-[20px] font-bold text-[#0F172A] group-hover:text-[#1D4ED8] transition-colors tracking-tight">
                    {item.hanzi}
                  </span>
                  <span className="text-[13px] text-[#1D4ED8] font-medium">{item.pinyin}</span>
                  {item.hanviet && (
                    <span className="text-[11px] font-semibold text-[#0369A1] uppercase tracking-wide bg-[#F0F9FF] px-1.5 py-0.5 rounded">
                      {item.hanviet}
                    </span>
                  )}
                </div>
                <p className="text-[13px] text-[#64748B] line-clamp-1">{item.meaningVi}</p>
              </div>
              <ChevronRight
                className={`w-4 h-4 text-[#CBD5E1] group-hover:text-[#1D4ED8] transition-colors ${
                  selectedWord?.id === item.id ? "text-[#1D4ED8] translate-x-0.5" : ""
                }`}
              />
            </button>
          ))}
        </div>
      </div>

      <div className="md:col-span-8 bg-white rounded-2xl border border-[#E2E8F0] shadow-xs overflow-y-auto max-h-[700px]">
        {selectedWord ? (
          <div className="p-6 sm:p-8 space-y-6">
            <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-[#F1F5F9]">
              <div className="space-y-2">
                <div className="flex items-end gap-4">
                  <h2 className="text-5xl sm:text-6xl font-bold text-[#0F172A] tracking-tight">
                    {selectedWord.hanzi}
                  </h2>
                  <button
                    type="button"
                    onClick={() => onSpeak(selectedWord.hanzi)}
                    className="mb-1.5 p-2.5 rounded-full bg-[#EFF6FF] text-[#1D4ED8] hover:bg-[#1D4ED8] hover:text-white transition-all shadow-2xs"
                    title="Nghe phát âm"
                  >
                    <Volume2 className="w-5 h-5" />
                  </button>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-xl text-[#1D4ED8] font-medium">{selectedWord.pinyin}</span>
                  <span className="text-[#94A3B8]">|</span>
                  <span className="text-lg text-[#64748B]">
                    Hán Việt:{" "}
                    <span className="font-semibold text-[#0369A1] uppercase">
                      {selectedWord.hanviet}
                    </span>
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2.5">
                {selectedWord.hskLevel > 0 && (
                  <div className="px-3 py-1.5 bg-[#EFF6FF] text-[#1D4ED8] rounded-xl border border-[#BFDBFE] flex items-center gap-1.5 shadow-2xs">
                    <Sparkles className="w-4 h-4" />
                    <span className="text-xs font-bold">HSK {selectedWord.hskLevel}</span>
                  </div>
                )}

                <div className="relative">
                  <button
                    type="button"
                    onClick={onToggleAddToDeck}
                    className="px-3.5 py-1.5 bg-[#1D4ED8] text-white hover:bg-[#1E40AF] rounded-xl flex items-center gap-2 text-sm font-bold shadow-xs transition-all cursor-pointer"
                  >
                    <FolderPlus className="w-4 h-4" />
                    <span>Lưu vào bộ thẻ</span>
                  </button>

                  <AddToDeckPopover
                    isOpen={isAddToDeckOpen}
                    onClose={onCloseAddToDeck}
                    word={selectedWord}
                  />
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1.5 p-1 bg-[#F1F5F9] rounded-xl w-fit border border-[#E2E8F0]">
              <button
                type="button"
                onClick={() => onDetailTabChange("definition")}
                className={`px-3.5 py-1.5 rounded-lg text-[13px] font-semibold transition-all ${
                  detailTab === "definition"
                    ? "bg-white text-[#0F172A] shadow-2xs"
                    : "text-[#64748B] hover:text-[#0F172A]"
                }`}
              >
                📖 Định nghĩa &amp; Ví dụ
              </button>
              <button
                type="button"
                onClick={() => onDetailTabChange("strokes")}
                className={`px-3.5 py-1.5 rounded-lg text-[13px] font-semibold transition-all flex items-center gap-1.5 ${
                  detailTab === "strokes"
                    ? "bg-white text-[#1D4ED8] shadow-2xs"
                    : "text-[#64748B] hover:text-[#0F172A]"
                }`}
              >
                <PenTool className="w-3.5 h-3.5" />
                <span>Nét bút thuận &amp; Tập viết</span>
              </button>
            </div>

            {detailTab === "definition" ? (
              <div className="space-y-6 animate-in fade-in duration-150">
                <div className="space-y-2.5">
                  <div className="flex items-center gap-2 text-[#64748B]">
                    <BookOpen className="w-4 h-4" />
                    <h3 className="font-bold uppercase text-[12px] tracking-widest">
                      Định nghĩa &amp; Nghĩa
                    </h3>
                  </div>
                  <div className="p-5 rounded-2xl bg-[#F8FAFC] border border-[#F1F5F9]">
                    <p className="text-xl text-[#0F172A] leading-relaxed font-medium">
                      {selectedWord.meaningVi}
                    </p>
                    {selectedWord.meaningEn && (
                      <p className="mt-2 text-[#64748B] italic text-[14px]">
                        English: {selectedWord.meaningEn}
                      </p>
                    )}
                  </div>
                </div>

                {selectedWord.exampleHanzi && (
                  <div className="space-y-2.5">
                    <h3 className="font-bold uppercase text-[12px] tracking-widest text-[#64748B]">
                      Ví dụ minh họa
                    </h3>
                    <div className="p-5 rounded-2xl border border-[#E2E8F0] space-y-2 hover:border-[#BFDBFE] transition-colors bg-white">
                      <p className="text-2xl text-[#0F172A] font-medium">
                        {selectedWord.exampleHanzi}
                      </p>
                      <div className="space-y-0.5">
                        <p className="text-[#1D4ED8] font-medium text-[15px]">
                          {selectedWord.examplePinyin}
                        </p>
                        <p className="text-[#475569] text-[14px]">{selectedWord.exampleVi}</p>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <HanziWriterView
                key={selectedWord.id}
                hanzi={selectedWord.hanzi}
                pinyin={selectedWord.pinyin}
                meaning={selectedWord.meaningVi}
              />
            )}
          </div>
        ) : (
          <div className="h-full flex flex-col items-center justify-center text-[#94A3B8] p-8 text-center min-h-[400px]">
            <div className="w-16 h-16 bg-[#F8FAFC] rounded-full flex items-center justify-center mb-4">
              <Search className="w-8 h-8 opacity-20" />
            </div>
            <p>Chọn một từ bên trái để xem chi tiết và nét viết</p>
          </div>
        )}
      </div>
    </div>
  );
}
