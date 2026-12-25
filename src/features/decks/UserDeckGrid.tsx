import React from "react";
import Link from "next/link";
import { ArrowRight, BookOpen, FolderPlus, Plus, Trash2 } from "lucide-react";
import type { DeckItem } from "./types";

interface UserDeckGridProps {
  userDecks: DeckItem[];
  onOpenCreateModal: () => void;
  onRequestDeleteDeck: (deck: DeckItem) => void;
}

export function UserDeckGrid({
  userDecks,
  onOpenCreateModal,
  onRequestDeleteDeck,
}: UserDeckGridProps) {
  return (
    <section className="space-y-4">
      <div className="flex items-center justify-between">
        <span className="text-[12px] font-bold text-[#64748B] uppercase tracking-wider">
          Bộ thẻ cá nhân của tôi ({userDecks.length})
        </span>
      </div>

      {userDecks.length === 0 ? (
        <div className="border border-dashed border-[#CBD5E1] rounded-2xl p-8 sm:p-12 text-center bg-white space-y-4">
          <div className="w-14 h-14 rounded-2xl bg-[#EFF6FF] text-[#1D4ED8] flex items-center justify-center mx-auto shadow-xs">
            <FolderPlus className="w-7 h-7" />
          </div>
          <div className="space-y-1">
            <h3 className="font-bold text-[#0F172A] text-[16px]">
              Bạn chưa có bộ thẻ cá nhân nào
            </h3>
            <p className="text-[13px] text-[#64748B] max-w-md mx-auto">
              Hãy tạo bộ thẻ theo chủ đề riêng của bạn (Giao tiếp, Du lịch, Mua sắm...) để gom từ vựng ôn tập mỗi ngày.
            </p>
          </div>
          <button
            onClick={onOpenCreateModal}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white border border-[#CBD5E1] hover:border-[#1D4ED8] text-[#1D4ED8] font-semibold text-[13px] shadow-2xs transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>Tạo bộ thẻ đầu tiên</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {userDecks.map((deck) => (
            <div
              key={deck.id}
              className="bg-white rounded-2xl border border-[#E2E8F0] hover:border-[#BFDBFE] p-6 space-y-4 shadow-2xs hover:shadow-xs transition-all flex flex-col justify-between"
            >
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-3">
                  <Link
                    href={`/decks/${deck.id}`}
                    className="font-bold text-[#0F172A] text-[17px] leading-tight hover:text-[#1D4ED8] transition-colors flex-1"
                  >
                    {deck.name}
                  </Link>
                  <button
                    type="button"
                    onClick={() => onRequestDeleteDeck(deck)}
                    className="p-1.5 text-[#94A3B8] hover:text-red-600 rounded-lg hover:bg-red-50 transition-colors"
                    title="Xóa bộ thẻ"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                {deck.description && (
                  <p className="text-[13px] text-[#64748B] line-clamp-2">
                    {deck.description}
                  </p>
                )}
              </div>

              <div className="pt-2 border-t border-[#F1F5F9] flex items-center justify-between">
                <span className="text-[13px] font-medium text-[#64748B]">
                  {deck.cardCount || 0} từ vựng
                </span>
                <div className="flex items-center gap-3">
                  <Link
                    href={`/decks/${deck.id}`}
                    className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#64748B] hover:text-[#0F172A] transition-colors"
                  >
                    <BookOpen className="w-3.5 h-3.5" />
                    <span>Xem từ</span>
                  </Link>
                  <Link
                    href={`/review?deckId=${deck.id}`}
                    className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#1D4ED8] hover:text-[#1E40AF] transition-colors"
                  >
                    <span>Ôn tập</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
