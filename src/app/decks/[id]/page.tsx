"use client";

import React, { useState, useEffect, use } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Search,
  Volume2,
  Sparkles,
  Lock,
  Layers,
  Loader2,
  X,
  Trash2,
} from "lucide-react";
import { getDeckDetails, removeWordFromDeck } from "@/server/actions/decks";
import { ConfirmModal } from "@/components/ConfirmModal";
import { getFsrsProgress, type FsrsProgress } from "@/server/actions/progress";

interface WordItem {
  id: number;
  hanzi: string;
  traditional?: string | null;
  pinyin: string;
  pinyinClean: string;
  hanviet: string;
  meaningVi: string;
  meaningEn?: string | null;
  partsOfSpeech?: string | null;
  hskLevel: number;
  exampleHanzi?: string | null;
  examplePinyin?: string | null;
  exampleVi?: string | null;
}

interface DeckItem {
  id: string;
  name: string;
  description: string | null;
  isSystem: boolean;
}

export default function DeckDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  // Mở gói params trong Next.js 16 bằng React.use()
  const { id: deckId } = use(params);

  const [deck, setDeck] = useState<DeckItem | null>(null);
  const [words, setWords] = useState<WordItem[]>([]);
  const [searchFilter, setSearchFilter] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [progress, setProgress] = useState<FsrsProgress | null>(null); // Trạng thái tiến độ FSRS của bộ thẻ 
  // Trạng thái xóa từ vựng
  const [wordToDelete, setWordToDelete] = useState<WordItem | null>(null); // Từ đang chờ xác nhận xóa
  const [isDeleting, setIsDeleting] = useState(false); // Trạng thái đang xóa

  // Sử dụng useEffect để tải dữ liệu khi component được mount
  useEffect(() => {
    let ignore = false;
    async function loadData() {
      try {
        const [res, prog] = await Promise.all([
          getDeckDetails(deckId),
          getFsrsProgress(deckId)
        ]);
        // Lấy chi tiết bộ thẻ
        // Lấy tiến độ FSRS của bộ thẻ
        if (!ignore && res) {
          setDeck(res.deck as DeckItem);
          setWords(res.words as WordItem[]); // Lưu danh sách từ vựng vào state
          setProgress(prog);
        }
      } catch (err) {
        if (!ignore) console.error("Lỗi tải chi tiết bộ thẻ:", err);
      } finally {
        if (!ignore) setIsLoading(false);
      }
    }
    loadData();
    return () => {
      ignore = true;
    };
  }, [deckId]);

    // Phát âm chữ Hán
  const handleSpeak = (text: string) => {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = "zh-CN";
      window.speechSynthesis.speak(utterance);
    }
  };

    // Xác nhận xóa từ khi bấm nút Xóa trên Modal
    const handleConfirmDeleteWord = async () => {
    if (!wordToDelete) return;

    setIsDeleting(true);
    const res = await removeWordFromDeck(deckId, wordToDelete.id);

    if (res.success) {
      // Cập nhật danh sách từ ngay lập tức
      setWords((prev) => prev.filter((w) => w.id !== wordToDelete.id));
      setWordToDelete(null); // Đóng modal
    } else {
      alert(res.error || "Không thể xóa từ lúc này.");
    }
    setIsDeleting(false);
  };


  // Lọc từ vựng nội bộ theo từ khóa người dùng gõ
  const filteredWords = words.filter((w) => {
    if (!searchFilter.trim()) return true;
    const term = searchFilter.toLowerCase().trim();
    return (
      w.hanzi.includes(term) ||   // Tìm kiếm theo chữ Hán
      w.traditional?.includes(term) ||  // Tìm kiếm theo chữ Hán truyền thống
      w.pinyin.toLowerCase().includes(term) ||  // Tìm kiếm theo Pinyin
      w.pinyinClean.toLowerCase().includes(term) ||
      w.hanviet.toLowerCase().includes(term) ||
      w.meaningVi.toLowerCase().includes(term)
    );
  });

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] space-y-3">
        <Loader2 className="w-8 h-8 animate-spin text-[#1D4ED8]" />
        <p className="text-[14px] text-[#64748B]">Đang tải danh sách từ vựng...</p>
      </div>
    );
  }

  if (!deck) {
    return (
      <div className="p-12 text-center bg-white rounded-2xl border border-dashed border-[#CBD5E1] max-w-xl mx-auto space-y-4">
        <p className="text-base font-semibold text-[#0F172A]">Bộ thẻ không tồn tại hoặc đã bị xóa</p>
        <Link
          href="/decks"
          className="inline-flex items-center gap-2 text-[#1D4ED8] font-semibold text-[14px] hover:underline"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Quay lại danh sách bộ thẻ</span>
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-5xl mx-auto pb-16">
      {/* 1. NÚT QUAY LẠI & HEADER */}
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
              {words.length} từ vựng cốt lõi • {deck.description || "Danh sách từ vựng chi tiết"}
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
                  {/* Dải xanh lá: Đã thuộc */}
                  <div
                    className="bg-[#15803D] h-full transition-all duration-500"
                    style={{ width: `${progress.percentMastered}%` }}
                    title={`Đã thuộc: ${progress.masteredCount} từ`}
                  />
                  {/* Dải xanh dương: Đang học */}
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

      {/* 2. THANH TÌM KIẾM TỪ VỰNG NỘI BỘ */}
      <div className="relative">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-[#94A3B8]" />
        <input
          type="text"
          value={searchFilter}
          onChange={(e) => setSearchFilter(e.target.value)}
          placeholder={`Tìm nhanh trong ${words.length} từ (chữ Hán, Pinyin, Hán Việt, nghĩa)...`}
          className="w-full h-11 pl-11 pr-10 rounded-xl bg-white border border-[#CBD5E1] focus:border-[#1D4ED8] focus:ring-4 focus:ring-[#1D4ED8]/10 outline-none text-[14px] text-[#0F172A] placeholder:text-[#94A3B8] shadow-2xs transition-all"
        />
        {searchFilter && (
          <button
            onClick={() => setSearchFilter("")}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-[#94A3B8] hover:text-[#0F172A]"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* 3. DANH SÁCH TỪ VỰNG */}
      <div className="space-y-3">
        <div className="flex items-center justify-between text-[13px] text-[#64748B] px-1">
          <span>
            Hiển thị <strong>{filteredWords.length}</strong> / {words.length} từ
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
                    onClick={() => handleSpeak(word.hanzi)}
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

                                    {/* Nút xóa từ - chỉ hiển thị trên bộ thẻ người dùng tạo */}
                  {!deck.isSystem && (
                    <button
                      type="button"
                      onClick={() => setWordToDelete(word)}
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
      <ConfirmModal
        isOpen={!!wordToDelete}
        onClose={() => setWordToDelete(null)}
        onConfirm={handleConfirmDeleteWord}
        title="Xóa từ khỏi bộ thẻ?"
        description={`Bạn có chắc chắn muốn xóa từ "${wordToDelete?.hanzi}" (${wordToDelete?.pinyin} - ${wordToDelete?.meaningVi}) khỏi bộ thẻ này không?`}
        confirmText="Xóa từ này"
        isLoading={isDeleting}
      />
    </div>
  );
}