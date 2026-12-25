"use client";

import React, { useState, useRef, useEffect, useCallback } from "react";
import { X, RotateCcw, Trash2, Search, Loader2 } from "lucide-react";
import {
  HandwritingCanvas,
  HandwritingCanvasRef,
} from "@/components/HandwritingCanvas";
import type { InkStroke } from "@/app/api/handwriting/recognize/route";

interface HandwritingSearchDropdownProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectWord: (text: string) => void;
}

export function HandwritingSearchDropdown({
  isOpen,
  onClose,
  onSelectWord,
}: HandwritingSearchDropdownProps) {
  const canvasRef = useRef<HandwritingCanvasRef | null>(null);

  const [composedText, setComposedText] = useState("");
  const [candidates, setCandidates] = useState<string[]>([]);
  const [isRecognizing, setIsRecognizing] = useState(false);

  // Reset khi mở dropdown
  useEffect(() => {
    if (isOpen) {
      const timer = setTimeout(() => {
        setComposedText("");
        setCandidates([]);
        setIsRecognizing(false);
        canvasRef.current?.clear();
      }, 0);
      return () => clearTimeout(timer);
    }
  }, [isOpen]);

  // Lắng nghe phím Escape để đóng
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  // Debounce nhận diện nét vẽ 250ms
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  const handleStrokesChange = useCallback((strokes: InkStroke[]) => {
    if (timerRef.current) clearTimeout(timerRef.current);

    if (strokes.length === 0) {
      setCandidates([]);
      setIsRecognizing(false);
      return;
    }

    setIsRecognizing(true);
    timerRef.current = setTimeout(async () => {
      try {
        const res = await fetch("/api/handwriting/recognize", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ strokes, width: 260, height: 260 }),
        });
        const data = await res.json();
        setCandidates(data.candidates || []);
      } catch (err) {
        console.error("Lỗi nhận diện nét vẽ:", err);
        setCandidates([]);
      } finally {
        setIsRecognizing(false);
      }
    }, 250);
  }, []);

  const handlePick = (char: string) => {
    setComposedText((prev) => prev + char);
    canvasRef.current?.clear();
    setCandidates([]);
  };

  const handleSubmit = () => {
    const q = composedText.trim();
    if (q) {
      onSelectWord(q);
      onClose();
    }
  };

  if (!isOpen) return null;

  return (
    <>
      {/* Lớp nền trong suốt bắt click ra ngoài (không làm đen màn hình) */}
      <div className="fixed inset-0 z-30" onClick={onClose} />

      {/* Bảng vẽ gắn trực tiếp ngay dưới thanh tìm kiếm */}
      <div className="absolute left-0 right-0 top-full mt-2 z-40 bg-white rounded-3xl shadow-xl border border-[#CBD5E1] p-5 space-y-4 animate-in fade-in slide-in-from-top-2 duration-150">
        {/* Header bảng vẽ */}
        <div className="flex items-center justify-between pb-2 border-b border-[#F1F5F9]">
          <div className="flex items-center gap-2">
            <span className="text-base font-bold text-[#0F172A]">✍️ Bàn vẽ chữ Hán</span>
            <span className="text-[12px] text-[#64748B] hidden sm:inline">
              Vẽ bằng chuột hoặc cảm ứng
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-[#94A3B8] hover:text-[#0F172A] hover:bg-[#F1F5F9] transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Khối vẽ & Ô chuỗi đang nhập */}
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-start">
          {/* Cột trái: Canvas vẽ */}
          <div className="sm:col-span-6 flex flex-col items-center">
            <HandwritingCanvas
              ref={canvasRef}
              width={260}
              height={260}
              onStrokesChange={handleStrokesChange}
            />
            {/* Nút thao tác dưới Canvas */}
            <div className="flex items-center justify-between w-[260px] mt-2 px-1">
              <button
                type="button"
                onClick={() => canvasRef.current?.undo()}
                className="flex items-center gap-1 text-[12px] font-semibold text-[#64748B] hover:text-[#0F172A] transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Hoàn tác nét</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  canvasRef.current?.clear();
                  setCandidates([]);
                }}
                className="flex items-center gap-1 text-[12px] font-semibold text-[#64748B] hover:text-[#DC2626] transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Xóa ô vẽ</span>
              </button>
            </div>
          </div>

          {/* Cột phải: Ứng viên & Tra cứu */}
          <div className="sm:col-span-6 space-y-3.5">
            {/* Ô từ đang ghép */}
            <div className="p-3 rounded-2xl bg-[#F8FAFC] border border-[#E2E8F0]">
              <div className="flex items-center justify-between">
                <span className="text-[12px] text-[#64748B] font-medium">Từ đang ghép:</span>
                {composedText && (
                  <button
                    type="button"
                    onClick={() => setComposedText((prev) => prev.slice(0, -1))}
                    className="text-[11px] font-semibold text-[#64748B] hover:text-[#DC2626]"
                  >
                    ⌫ Xóa ký tự
                  </button>
                )}
              </div>
              <div className="text-2xl font-bold text-[#1D4ED8] tracking-wider min-h-[36px] flex items-center mt-1">
                {composedText || (
                  <span className="text-sm font-normal text-[#94A3B8] italic">
                    (chọn gợi ý bên dưới)
                  </span>
                )}
              </div>
            </div>

            {/* Danh sách ứng viên gợi ý */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-[12px] font-semibold text-[#64748B]">
                  Gợi ý nhận diện:
                </span>
                {isRecognizing && (
                  <div className="flex items-center gap-1 text-[11px] text-[#1D4ED8]">
                    <Loader2 className="w-3 h-3 animate-spin" />
                    <span>Đang nhận diện...</span>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-4 gap-1.5 min-h-[96px]">
                {candidates.length > 0 ? (
                  candidates.slice(0, 8).map((char, idx) => (
                    <button
                      key={`${char}-${idx}`}
                      type="button"
                      onClick={() => handlePick(char)}
                      className={`h-11 rounded-xl text-xl font-bold transition-all border flex items-center justify-center ${
                        idx === 0
                          ? "bg-[#EFF6FF] text-[#1D4ED8] border-[#1D4ED8] shadow-xs hover:bg-[#DBEAFE]"
                          : "bg-white text-[#0F172A] border-[#E2E8F0] hover:border-[#CBD5E1] hover:bg-[#F8FAFC]"
                      }`}
                    >
                      {char}
                    </button>
                  ))
                ) : (
                  <div className="col-span-4 flex items-center justify-center p-4 border border-dashed border-[#E2E8F0] rounded-xl text-[12px] text-[#94A3B8] text-center">
                    Vẽ chữ Hán vào ô kẻ bên trái để xem danh sách gợi ý
                  </div>
                )}
              </div>
            </div>

            {/* Nút tra từ ngay */}
            <button
              type="button"
              onClick={handleSubmit}
              disabled={!composedText.trim()}
              className="w-full h-11 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] disabled:opacity-40 disabled:hover:bg-[#1D4ED8] text-white font-bold text-[14px] flex items-center justify-center gap-2 shadow-xs transition-all cursor-pointer disabled:cursor-not-allowed"
            >
              <Search className="w-4 h-4" />
              <span>Tra cứu ngay</span>
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
