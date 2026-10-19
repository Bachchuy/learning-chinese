"use client";

import React, { useState, useEffect, useCallback } from "react";
import { X, Loader2, FolderPlus, Check, Plus, BookOpen } from "lucide-react";
import Link from "next/link";
import { getUserDecks, addWordToDeck } from "@/server/actions/decks";

// Interface cho props của modal (interface là một kiểu dữ liệu định nghĩa cấu trúc của một object, trong trường hợp này là props của component AddToDeckModal)
interface AddToDeckModalProps {
  isOpen: boolean;
  onClose: () => void;
  word: {
    id: number;
    hanzi: string;
    pinyin: string;
    meaningVi: string;
  } | null;
}

interface DeckItem {
  id: string;
  name: string;
  description: string | null;
  cardCount: number;
}

// Component modal thêm từ vựng vào bộ thẻ
export function AddToDeckModal({ isOpen, onClose, word }: AddToDeckModalProps) {
  const [decks, setDecks] = useState<DeckItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [addingDeckId, setAddingDeckId] = useState<string | null>(null);
  const [successDeckId, setSuccessDeckId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Đóng modal và reset trạng thái
  const handleClose = useCallback(() => {
    setError(null);
    setSuccessDeckId(null);
    setAddingDeckId(null);
    onClose();
  }, [onClose]);

  // Load danh sách bộ thẻ cá nhân khi mở modal
  useEffect(() => {
    if (!isOpen) return;

    let isMounted = true;

    // Tránh cascading render bằng cách đẩy sang micro-task
    const timer = setTimeout(() => {
      setIsLoading(true);
      setError(null);
      setSuccessDeckId(null);
    }, 0);

    getUserDecks()
      .then((data) => {
        if (isMounted) {
          setDecks(data);
        }
      })
      .catch((err) => {
        console.error("Lỗi tải bộ thẻ:", err);
        if (isMounted) setError("Không thể tải danh sách bộ thẻ.");
      })
      .finally(() => {
        if (isMounted) setIsLoading(false);
      });

    // Lắng nghe phím Escape để đóng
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

  // Xử lý khi bấm nút thêm vào một bộ thẻ
  const handleAdd = async (deckId: string) => {
    setAddingDeckId(deckId);
    setError(null);

    const res = await addWordToDeck(deckId, word.id);

    if (res.success) {
      setSuccessDeckId(deckId);
      // Đợi 1 giây để người dùng thấy trạng thái "Đã thêm" rồi đóng modal
      setTimeout(() => {
        handleClose();
      }, 1000);
    } else {
      setError(res.error || "Không thể thêm từ vào bộ thẻ.");
      setAddingDeckId(null);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="relative w-full max-w-md bg-white rounded-2xl shadow-xl border border-[#E2E8F0] overflow-hidden">
        {/* Header Modal */}
        <div className="flex items-center justify-between p-5 border-b border-[#F1F5F9] bg-[#F8FAFC]">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#EFF6FF] text-[#1D4ED8] flex items-center justify-center">
              <FolderPlus className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-bold text-[16px] text-[#0F172A]">Lưu vào bộ thẻ</h2>
              <p className="text-[12px] text-[#64748B]">Chọn bộ thẻ để thêm từ vựng này</p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="p-1.5 text-[#94A3B8] hover:text-[#0F172A] hover:bg-[#E2E8F0] rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Thông tin từ vựng đang chọn */}
        <div className="p-4 bg-[#EFF6FF]/60 border-b border-[#DBEAFE] flex items-center justify-between">
          <div className="flex items-baseline gap-3">
            <span className="text-2xl font-bold text-[#0F172A]">{word.hanzi}</span>
            <span className="text-[14px] text-[#1D4ED8] font-medium">{word.pinyin}</span>
          </div>
          <span className="text-[13px] text-[#334155] font-medium truncate max-w-[180px]">
            {word.meaningVi}
          </span>
        </div>

        {/* Nội dung danh sách bộ thẻ */}
        <div className="p-5 space-y-4 max-h-[340px] overflow-y-auto">
          {error && (
            <div className="p-3 text-[13px] font-medium text-[#DC2626] bg-[#FEF2F2] border border-[#FEE2E2] rounded-xl">
              {error}
            </div>
          )}

          {isLoading ? (
            <div className="py-10 flex flex-col items-center justify-center gap-2 text-[#64748B]">
              <Loader2 className="w-6 h-6 animate-spin text-[#1D4ED8]" />
              <span className="text-[13px]">Đang tải danh sách bộ thẻ...</span>
            </div>
          ) : decks.length === 0 ? (
            <div className="py-8 text-center space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-[#F1F5F9] text-[#64748B] flex items-center justify-center mx-auto">
                <BookOpen className="w-6 h-6" />
              </div>
              <div className="space-y-1">
                <p className="text-[14px] font-semibold text-[#0F172A]">Chưa có bộ thẻ cá nhân</p>
                <p className="text-[12px] text-[#64748B] max-w-xs mx-auto">
                  Bạn cần tạo ít nhất một bộ thẻ cá nhân để có thể lưu từ vựng vào.
                </p>
              </div>
              <Link
                href="/decks"
                onClick={handleClose}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#1D4ED8] text-white text-[13px] font-bold hover:bg-[#1E40AF] transition-all shadow-xs"
              >
                <Plus className="w-4 h-4" />
                Đến trang Bộ thẻ tạo ngay
              </Link>
            </div>
          ) : (
            <div className="space-y-2">
              {decks.map((deck) => {
                const isAdding = addingDeckId === deck.id;
                const isSuccess = successDeckId === deck.id;

                return (
                  <div
                    key={deck.id}
                    className="flex items-center justify-between p-3.5 rounded-xl border border-[#E2E8F0] hover:border-[#1D4ED8] hover:bg-[#F8FAFC] transition-all"
                  >
                    <div className="space-y-0.5">
                      <h4 className="font-semibold text-[14px] text-[#0F172A]">{deck.name}</h4>
                      <p className="text-[12px] text-[#64748B]">{deck.cardCount} từ vựng</p>
                    </div>

                    <button
                      type="button"
                      disabled={isAdding || isSuccess}
                      onClick={() => handleAdd(deck.id)}
                      className={`px-3 py-1.5 rounded-lg text-[13px] font-semibold flex items-center gap-1.5 transition-all shadow-2xs ${
                        isSuccess
                          ? "bg-[#DCFCE7] text-[#15803D] border border-[#BBF7D0]"
                          : isAdding
                          ? "bg-[#F1F5F9] text-[#64748B]"
                          : "bg-[#EFF6FF] text-[#1D4ED8] hover:bg-[#1D4ED8] hover:text-white"
                      }`}
                    >
                      {isSuccess ? (
                        <>
                          <Check className="w-4 h-4" />
                          <span>Đã thêm</span>
                        </>
                      ) : isAdding ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          <span>Đang lưu...</span>
                        </>
                      ) : (
                        <>
                          <Plus className="w-4 h-4" />
                          <span>Thêm</span>
                        </>
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 bg-[#F8FAFC] border-t border-[#F1F5F9] flex justify-end">
          <button
            type="button"
            onClick={handleClose}
            className="px-4 py-2 text-[13px] font-medium text-[#64748B] hover:text-[#0F172A] rounded-xl hover:bg-[#E2E8F0]/50 transition-colors"
          >
            Đóng
          </button>
        </div>
      </div>
    </div>
  );
}