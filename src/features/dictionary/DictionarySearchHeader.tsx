"use client";

import type { RefObject } from "react";
import { BookOpen, Loader2, PenTool, Search, X } from "lucide-react";
import { HandwritingSearchDropdown } from "@/components/HandwritingSearchDropdown";
import {
  dictionaryPlaceholder,
  type DictionarySearchMode,
} from "@/core/dictionary/search";

const QUICK_CHIPS = ["你好", "学习", "朋友", "喜欢", "时间", "苹果"];

export function DictionarySearchHeader({
  query,
  onQueryChange,
  searchMode,
  onSearchModeChange,
  isLoading,
  isHandwritingOpen,
  onToggleHandwriting,
  onCloseHandwriting,
  inputRef,
  onSelectQuery,
  onClearQuery,
}: {
  query: string;
  onQueryChange: (value: string) => void;
  searchMode: DictionarySearchMode;
  onSearchModeChange: (mode: DictionarySearchMode) => void;
  isLoading: boolean;
  isHandwritingOpen: boolean;
  onToggleHandwriting: () => void;
  onCloseHandwriting: () => void;
  inputRef: RefObject<HTMLInputElement | null>;
  onSelectQuery: (value: string) => void;
  onClearQuery: () => void;
}) {
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-[#EFF6FF] text-[#1D4ED8] flex items-center justify-center">
          <BookOpen className="w-5 h-5" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-[#0F172A]">Từ điển Tiếng Trung</h1>
          <p className="text-[14px] text-[#64748B]">Tra cứu và khám phá từ vựng HSK</p>
        </div>
      </div>

      <div className="flex items-center gap-1.5 p-1 bg-[#F1F5F9] rounded-xl w-fit border border-[#E2E8F0]">
        <button
          type="button"
          onClick={() => onSearchModeChange("all")}
          className={`px-3 py-1.5 rounded-lg text-[13px] font-medium transition-all ${
            searchMode === "all"
              ? "bg-white text-[#0F172A] shadow-2xs font-semibold"
              : "text-[#64748B] hover:text-[#0F172A]"
          }`}
        >
          Tất cả
        </button>
        <button
          type="button"
          onClick={() => onSearchModeChange("zh-vi")}
          className={`px-3 py-1.5 rounded-lg text-[13px] font-medium transition-all ${
            searchMode === "zh-vi"
              ? "bg-white text-[#1D4ED8] shadow-2xs font-semibold"
              : "text-[#64748B] hover:text-[#0F172A]"
          }`}
        >
          🇨🇳 Trung ➔ Việt
        </button>
        <button
          type="button"
          onClick={() => onSearchModeChange("vi-zh")}
          className={`px-3 py-1.5 rounded-lg text-[13px] font-medium transition-all ${
            searchMode === "vi-zh"
              ? "bg-white text-[#0369A1] shadow-2xs font-semibold"
              : "text-[#64748B] hover:text-[#0F172A]"
          }`}
        >
          🇻🇳 Việt ➔ Trung
        </button>
      </div>

      <div className="relative max-w-2xl">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-[#94A3B8] pointer-events-none" />
        <input
          ref={inputRef}
          type="text"
          value={query}
          onChange={(e) => onQueryChange(e.target.value)}
          placeholder={dictionaryPlaceholder(searchMode)}
          className="w-full h-[52px] pl-12 pr-24 rounded-2xl bg-white border border-[#CBD5E1] hover:border-[#94A3B8] focus:border-[#1D4ED8] focus:ring-4 focus:ring-[#1D4ED8]/10 outline-none text-[15px] text-[#0F172A] placeholder:text-[#94A3B8] shadow-xs transition-all"
          autoComplete="off"
          spellCheck={false}
        />

        <div className="absolute right-3.5 top-1/2 -translate-y-1/2 flex items-center gap-1.5">
          {isLoading && <Loader2 className="w-5 h-5 animate-spin text-[#1D4ED8]" />}

          <button
            type="button"
            onClick={onToggleHandwriting}
            className={`p-2 rounded-xl transition-all ${
              isHandwritingOpen
                ? "text-[#1D4ED8] bg-[#EFF6FF] ring-2 ring-[#1D4ED8]/20"
                : "text-[#64748B] hover:text-[#1D4ED8] hover:bg-[#EFF6FF]"
            }`}
            title="Vẽ chữ Hán để tra từ (Phím tắt: Alt + W)"
          >
            <PenTool className="w-4 h-4" />
          </button>

          {query ? (
            <button
              onClick={onClearQuery}
              className="w-8 h-8 flex items-center justify-center text-[#64748B] hover:text-[#0F172A] rounded-lg hover:bg-[#F1F5F9] transition-colors"
              title="Xóa tìm kiếm"
            >
              <X className="w-4 h-4" />
            </button>
          ) : (
            <kbd className="hidden sm:inline-flex items-center justify-center h-6 px-2 text-[12px] font-semibold text-[#64748B] bg-[#F1F5F9] border border-[#E2E8F0] rounded-md shadow-2xs">
              /
            </kbd>
          )}
        </div>

        <HandwritingSearchDropdown
          isOpen={isHandwritingOpen}
          onClose={onCloseHandwriting}
          onSelectWord={onSelectQuery}
        />
      </div>

      <div className="flex items-center gap-2 flex-wrap pt-1">
        <span className="text-[12px] font-semibold text-[#64748B]">Từ hay tra:</span>
        {QUICK_CHIPS.map((chip) => (
          <button
            key={chip}
            onClick={() => onSelectQuery(chip)}
            className="px-3 py-1 rounded-lg bg-white border border-[#E2E8F0] hover:border-[#BFDBFE] hover:bg-[#EFF6FF] text-[13px] text-[#0F172A] hover:text-[#1D4ED8] font-medium transition-colors shadow-2xs"
          >
            {chip}
          </button>
        ))}
      </div>
    </div>
  );
}
