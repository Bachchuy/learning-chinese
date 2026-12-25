"use client";

import React from "react";
import { Loader2, Plus } from "lucide-react";
import { CreateDeckModal } from "@/components/CreateDeckModal";
import { ConfirmModal } from "@/components/ConfirmModal";
import { SystemDeckCard } from "@/features/decks/SystemDeckCard";
import { UserDeckGrid } from "@/features/decks/UserDeckGrid";
import { useDecksOverview } from "@/features/decks/useDecksOverview";

export default function DecksPage() {
  const overview = useDecksOverview();

  if (overview.isLoading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] space-y-3">
        <Loader2 className="w-8 h-8 animate-spin text-[#1D4ED8]" />
        <p className="text-[14px] text-[#64748B]">Đang tải danh sách bộ thẻ...</p>
      </div>
    );
  }

  return (
    <div className="space-y-8 max-w-6xl mx-auto pb-12">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#0F172A]">Bộ Thẻ Từ Vựng</h1>
          <p className="text-[14px] text-[#64748B] mt-0.5">
            Ôn tập từ vựng và quản lý các bộ thẻ cá nhân của bạn.
          </p>
        </div>

        <button
          onClick={() => overview.setIsModalOpen(true)}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] text-white font-semibold text-[14px] shadow-xs transition-colors self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Tạo bộ thẻ mới</span>
        </button>
      </div>

      <SystemDeckCard systemDeck={overview.systemDeck} progress={overview.progress} />

      <UserDeckGrid
        userDecks={overview.userDecks}
        onOpenCreateModal={() => overview.setIsModalOpen(true)}
        onRequestDeleteDeck={overview.setDeckToDelete}
      />

      <CreateDeckModal
        isOpen={overview.isModalOpen}
        onClose={() => {
          overview.setIsModalOpen(false);
          overview.loadDecks();
        }}
      />

      <ConfirmModal
        isOpen={!!overview.deckToDelete}
        onClose={() => overview.setDeckToDelete(null)}
        onConfirm={overview.handleConfirmDeleteDeck}
        title="Xóa bộ thẻ cá nhân?"
        description={`Bạn có chắc chắn muốn xóa bộ thẻ "${overview.deckToDelete?.name}"? Toàn bộ từ vựng trong bộ thẻ này sẽ bị gỡ bỏ và hành động này không thể hoàn tác.`}
        confirmText="Xóa bộ thẻ"
        isLoading={overview.isDeletingDeck}
      />
    </div>
  );
}
