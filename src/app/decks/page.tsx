"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import {
  Layers,
  Plus,
  BookOpen,
  Sparkles,
  Lock,
  Trash2,
  FolderPlus,
  Loader2,
  ArrowRight,
} from "lucide-react";
import { getSystemDecks, getUserDecks, deleteDeck } from "@/server/actions/decks";
import { CreateDeckModal } from "@/components/CreateDeckModal";
import { ConfirmModal } from "@/components/ConfirmModal";
import { getFsrsProgress, type FsrsProgress } from "@/server/actions/progress";

interface DeckItem {
  id: string;
  name: string;
  description: string | null;
  isSystem: boolean;
  cardCount?: number;
  createdAt: Date;
}

export default function DecksPage() {
  const [systemDeck, setSystemDeck] = useState<DeckItem | null>(null);
  const [userDecks, setUserDecks] = useState<DeckItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  // Trạng thái xóa bộ thẻ
  const [deckToDelete, setDeckToDelete] = useState<DeckItem | null>(null); // Bộ thẻ chờ xóa
  const [isDeletingDeck, setIsDeletingDeck] = useState(false); // Trạng thái đang xóa

  const [progress, setProgress] = useState<FsrsProgress | null>(null); // Trạng thái tiến độ FSRS

  // Tải dữ liệu các bộ thẻ từ Server Actions
  const loadDecks = useCallback(async () => {
    try {
      const [sys, user, prog] = await Promise.all([
        getSystemDecks(),
        getUserDecks(),
        getFsrsProgress(), // Lấy tiến độ FSRS tổng quan
      ]);
      setSystemDeck(sys as DeckItem | null);
      setUserDecks(user as DeckItem[]);
      setProgress(prog);
    } catch (err) {
      console.error("Lỗi tải bộ thẻ:", err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadDecks();
    }, 0); // Đặt timeout 0 để đảm bảo loadDecks được gọi sau khi component mount. Tại sao lại chọn 0ms? Vì chúng ta muốn đảm bảo rằng loadDecks được gọi sau khi component đã được render lần đầu tiên, nhưng không muốn delay quá lâu. 0ms là một cách để đưa hàm vào hàng đợi thực thi sau khi các tác vụ hiện tại hoàn thành.
    return () => clearTimeout(timer); // Cleanup: hủy timeout nếu component unmount trước khi timeout kết thúc
  }, [loadDecks]);

  // Xóa bộ thẻ cá nhân
  // Xác nhận xóa bộ thẻ trên Modal
  const handleConfirmDeleteDeck = async () => {
    if (!deckToDelete) return;

    setIsDeletingDeck(true);
    try {
      const res = await deleteDeck(deckToDelete.id);
      if (res.success) {
        setUserDecks((prev) => prev.filter((d) => d.id !== deckToDelete.id));
        setDeckToDelete(null); // Đóng modal
      } else {
        alert(res.error || "Không thể xóa bộ thẻ lúc này");
      }
    } catch (err) {
      console.error("Lỗi khi xóa:", err);
      alert("Đã xảy ra lỗi khi xóa");
    } finally {
      setIsDeletingDeck(false);
    }
  };
  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] space-y-3">
        <Loader2 className="w-8 h-8 animate-spin text-[#1D4ED8]" />
        <p className="text-[14px] text-[#64748B]">Đang tải danh sách bộ thẻ...</p>
      </div>
    );
  }

  return (
    <div className="space-y-8 max-w-6xl mx-auto pb-12">
      {/* 1. HEADER TRANG */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#0F172A]">Bộ Thẻ Từ Vựng</h1>
          <p className="text-[14px] text-[#64748B] mt-0.5">
            Ôn tập từ vựng và quản lý các bộ thẻ cá nhân của bạn. 
          </p>
        </div>

        <button
          onClick={() => setIsModalOpen(true)}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] text-white font-semibold text-[14px] shadow-xs transition-colors self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Tạo bộ thẻ mới</span>
        </button>
      </div>

      {/* 2. KHỐI LỘ TRÌNH CHUẨN (SYSTEM DECK) */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-[12px] font-bold text-[#64748B] uppercase tracking-wider">
            Lộ trình chuẩn HSK 2.0 (Mặc định)
          </span>
          <span className="text-[12px] text-[#94A3B8]">Cấp độ 1/6</span>
        </div>

        {systemDeck && (
          <div className="bg-white rounded-2xl border border-[#BFDBFE] border-l-4 border-l-[#1D4ED8] p-6 lg:p-8 shadow-xs space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-1 rounded-md bg-[#EFF6FF] border border-[#BFDBFE] text-[#1D4ED8] text-[12px] font-bold flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5" />
                  HSK 1
                </span>
                <span className="px-2.5 py-1 rounded-md bg-[#F1F5F9] text-[#64748B] text-[12px] font-medium flex items-center gap-1">
                  <Lock className="w-3 h-3" />
                  Mặc định • Chỉ đọc
                </span>
              </div>
              <span className="text-[13px] font-medium text-[#64748B]">
                150 từ vựng cốt lõi
              </span>
            </div>

            <div>
              <h2 className="text-xl lg:text-2xl font-bold text-[#0F172A]">
                {systemDeck.name}
              </h2>
              <p className="text-[14px] text-[#64748B] mt-1">
                {systemDeck.description || "150 từ vựng cốt lõi tiếng Trung HSK cấp 1 kèm âm Hán-Việt."}
              </p>
            </div>

            {/* Thanh tiến độ */}
                        {/* Thanh tiến độ FSRS */}
            <div className="space-y-2 pt-1">
              <div className="flex items-center justify-between text-[13px]">
                <span className="text-[#64748B]">
                  Tiến độ:{" "}
                  <strong className="text-[#0F172A]">
                    {progress?.learnedCount || 0}/{progress?.totalWords || 150} từ
                  </strong>
                </span>
                <span className="text-[#1D4ED8] font-semibold">
                  {progress?.percentLearned || 0}%
                </span>
              </div>
              <div className="w-full h-2 rounded-full bg-[#E2E8F0] overflow-hidden flex">
                {/* Dải xanh lá: Đã thuộc */}
                <div
                  className="bg-[#15803D] h-full transition-all duration-500"
                  style={{ width: `${progress?.percentMastered || 0}%` }}
                  title={`Đã thuộc: ${progress?.masteredCount || 0} từ`}
                />
                {/* Dải xanh dương: Đang học */}
                <div
                  className="bg-[#1D4ED8] h-full transition-all duration-500"
                  style={{
                    width: `${Math.max(
                      0,
                      (progress?.percentLearned || 0) - (progress?.percentMastered || 0)
                    )}%`,
                  }}
                  title={`Đang học: ${(progress?.learnedCount || 0) - (progress?.masteredCount || 0)} từ`}
                />
              </div>
            </div>

            {/* Nút hành động */}
            <div className="flex flex-col sm:flex-row items-center gap-3 pt-2">
              <Link
                href="/review"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-[14px] font-semibold shadow-xs transition-colors"
              >
                <Layers className="w-4 h-4" />
                <span>Bắt đầu ôn tập</span>
              </Link>
              <Link
                href={`/decks/${systemDeck.id}`}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-white hover:bg-[#F8FAFC] text-[#0F172A] border border-[#CBD5E1] text-[14px] font-medium transition-colors"
>
                <BookOpen className="w-4 h-4 text-[#64748B]" />
                <span>Xem danh sách 150 từ</span>
              </Link>
            </div>
          </div>
        )}
      </section>

      {/* 3. KHỐI BỘ THẺ CÁ NHÂN (USER DECKS) */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <span className="text-[12px] font-bold text-[#64748B] uppercase tracking-wider">
            Bộ thẻ cá nhân của tôi ({userDecks.length})
          </span>
        </div>

        {userDecks.length === 0 ? (
          /* Trạng thái chưa có bộ thẻ cá nhân */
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
              onClick={() => setIsModalOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white border border-[#CBD5E1] hover:border-[#1D4ED8] text-[#1D4ED8] font-semibold text-[13px] shadow-2xs transition-colors"
            >
              <Plus className="w-4 h-4" />
              <span>Tạo bộ thẻ đầu tiên</span>
            </button>
          </div>
        ) : (
          /* Lưới danh sách bộ thẻ cá nhân */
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
                      onClick={() => setDeckToDelete(deck)}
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

      {/* 4. MODAL TẠO BỘ THẺ */}
      <CreateDeckModal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          loadDecks();
        }}
      />

      {/* 5. MODAL XÁC NHẬN XÓA BỘ THẺ */}
      <ConfirmModal
        isOpen={!!deckToDelete}
        onClose={() => setDeckToDelete(null)}
        onConfirm={handleConfirmDeleteDeck}
        title="Xóa bộ thẻ cá nhân?"
        description={`Bạn có chắc chắn muốn xóa bộ thẻ "${deckToDelete?.name}"? Toàn bộ từ vựng trong bộ thẻ này sẽ bị gỡ bỏ và hành động này không thể hoàn tác.`}
        confirmText="Xóa bộ thẻ"
        isLoading={isDeletingDeck}
      />
    </div>
  );
}