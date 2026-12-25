"use client";

import React, { use } from "react";
import Link from "next/link";
import { ArrowLeft, Loader2 } from "lucide-react";
import { ConfirmModal } from "@/components/ConfirmModal";
import { DeckDetailHeader } from "@/features/decks/DeckDetailHeader";
import { DeckWordList } from "@/features/decks/DeckWordList";
import { useDeckDetail } from "@/features/decks/useDeckDetail";

export default function DeckDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id: deckId } = use(params);
  const detail = useDeckDetail(deckId);

  if (detail.isLoading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] space-y-3">
        <Loader2 className="w-8 h-8 animate-spin text-[#1D4ED8]" />
        <p className="text-[14px] text-[#64748B]">Đang tải danh sách từ vựng...</p>
      </div>
    );
  }

  if (!detail.deck) {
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
      <DeckDetailHeader deck={detail.deck} wordCount={detail.words.length} progress={detail.progress} />

      <DeckWordList
        isSystemDeck={detail.deck.isSystem}
        totalWords={detail.words.length}
        filteredWords={detail.filteredWords}
        searchFilter={detail.searchFilter}
        onSearchChange={detail.setSearchFilter}
        onSpeak={detail.handleSpeak}
        onRequestDeleteWord={detail.setWordToDelete}
      />

      <ConfirmModal
        isOpen={!!detail.wordToDelete}
        onClose={() => detail.setWordToDelete(null)}
        onConfirm={detail.handleConfirmDeleteWord}
        title="Xóa từ khỏi bộ thẻ?"
        description={`Bạn có chắc chắn muốn xóa từ "${detail.wordToDelete?.hanzi}" (${detail.wordToDelete?.pinyin} - ${detail.wordToDelete?.meaningVi}) khỏi bộ thẻ này không?`}
        confirmText="Xóa từ này"
        isLoading={detail.isDeleting}
      />
    </div>
  );
}
