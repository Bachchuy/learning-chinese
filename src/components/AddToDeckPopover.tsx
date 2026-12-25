"use client";

import React, { useState, useEffect, useCallback } from "react";
import { FolderPlus, Check, Plus, Loader2 } from "lucide-react";
import Link from "next/link";
import { getUserDecks, addWordToDeck } from "@/server/actions/decks";

interface DeckItem {
  id: string;
  name: string;
  description: string | null;
  cardCount: number;
}

interface AddToDeckPopoverProps {
  isOpen: boolean;
  onClose: () => void;
  word: {
    id: number;
    hanzi: string;
    pinyin: string;
    meaningVi: string;
  } | null;
}

export function AddToDeckPopover({
  isOpen,
  onClose,
  word,
}: AddToDeckPopoverProps) {
  const [decks, setDecks] = useState<DeckItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [addingDeckId, setAddingDeckId] = useState<string | null>(null);
  const [successDeckId, setSuccessDeckId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleClose = useCallback(() => {
    setError(null);
    setSuccessDeckId(null);
    setAddingDeckId(null);
    onClose();
  }, [onClose]);

  useEffect(() => {
    if (!isOpen) return;

    let isMounted = true;
    const timer = setTimeout(() => {
      setIsLoading(true);
      setError(null);
      setSuccessDeckId(null);
    }, 0);

    getUserDecks()
      .then((data) => {
        if (isMounted) setDecks(data);
      })
      .catch((err) => {
        console.error("Lỗi tải bộ thẻ:", err);
        if (isMounted) setError("Không thể tải danh sách bộ thẻ.");
      })
      .finally(() => {
        if (isMounted) setIsLoading(false);
      });

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") handleClose();
    };
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      isMounted = false;
      clearTimeout(timer);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, handleClose]);

  if (!isOpen || !word) return null;

  const handleAdd = async (deckId: string) => {
    setAddingDeckId(deckId);
    setError(null);

    const res = await addWordToDeck(deckId, word.id);

    if (res.success) {
      setSuccessDeckId(deckId);
      setTimeout(() => {
        handleClose();
      }, 700);
    } else {
      setError(res.error || "Không thể thêm vào bộ thẻ.");
      setAddingDeckId(null);
    }
  };

  return (
    <>
      {/* Nền trong suốt bắt click ra ngoài */}
      <div className="fixed inset-0 z-30" onClick={handleClose} />

      {/* Menu thả xuống ngay dưới nút */}
      <div className="absolute right-0 top-full mt-2 z-40 w-72 bg-white rounded-2xl shadow-xl border border-[#CBD5E1] p-3 space-y-2.5 animate-in fade-in slide-in-from-top-1 duration-150">
        <div className="flex items-center justify-between pb-1.5 border-b border-[#F1F5F9]">
          <span className="text-[12px] font-bold text-[#64748B] uppercase tracking-wider">
            Lưu vào bộ thẻ
          </span>
          <span className="text-[12px] font-bold text-[#1D4ED8]">
            {word.hanzi}
          </span>
        </div>

        {error && (
          <div className="p-2 text-[11px] text-red-600 bg-red-50 rounded-lg">
            {error}
          </div>
        )}

        <div className="max-h-56 overflow-y-auto space-y-1 divide-y divide-transparent">
          {isLoading ? (
            <div className="py-6 flex flex-col items-center justify-center space-y-2 text-[#94A3B8]">
              <Loader2 className="w-5 h-5 animate-spin text-[#1D4ED8]" />
              <span className="text-[12px]">Đang tải bộ thẻ...</span>
            </div>
          ) : decks.length === 0 ? (
            <div className="py-4 text-center space-y-2">
              <p className="text-[12px] text-[#64748B]">Chưa có bộ thẻ cá nhân</p>
              <Link
                href="/decks"
                onClick={handleClose}
                className="inline-flex items-center gap-1 text-[12px] font-bold text-[#1D4ED8] hover:underline"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Tạo bộ thẻ ngay</span>
              </Link>
            </div>
          ) : (
            decks.map((deck) => {
              const isAdding = addingDeckId === deck.id;
              const isSuccess = successDeckId === deck.id;

              return (
                <button
                  key={deck.id}
                  type="button"
                  onClick={() => handleAdd(deck.id)}
                  disabled={isAdding || isSuccess}
                  className={`w-full text-left p-2.5 rounded-xl transition-all flex items-center justify-between group ${
                    isSuccess
                      ? "bg-green-50 text-green-700"
                      : "hover:bg-[#F8FAFC] text-[#0F172A]"
                  }`}
                >
                  <div className="min-w-0 pr-2">
                    <p className="text-[13px] font-semibold truncate group-hover:text-[#1D4ED8] transition-colors">
                      {deck.name}
                    </p>
                    <p className="text-[11px] text-[#94A3B8]">
                      {deck.cardCount} thẻ
                    </p>
                  </div>

                  <div className="shrink-0">
                    {isAdding ? (
                      <Loader2 className="w-4 h-4 animate-spin text-[#1D4ED8]" />
                    ) : isSuccess ? (
                      <Check className="w-4 h-4 text-green-600 font-bold" />
                    ) : (
                      <FolderPlus className="w-4 h-4 text-[#CBD5E1] group-hover:text-[#1D4ED8] transition-colors" />
                    )}
                  </div>
                </button>
              );
            })
          )}
        </div>

        <div className="pt-1.5 border-t border-[#F1F5F9] flex items-center justify-between">
          <Link
            href="/decks"
            onClick={handleClose}
            className="text-[11px] font-semibold text-[#64748B] hover:text-[#1D4ED8] transition-colors flex items-center gap-1"
          >
            <Plus className="w-3 h-3" />
            <span>Quản lý bộ thẻ</span>
          </Link>
        </div>
      </div>
    </>
  );
}
