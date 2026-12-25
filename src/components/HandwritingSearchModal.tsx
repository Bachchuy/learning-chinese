"use client";

import React, { useState, useRef, useEffect, useCallback } from "react";
import { X, RotateCcw, Trash2, Search, Loader2 } from "lucide-react";
import {
  HandwritingCanvas,
  HandwritingCanvasRef,
} from "@/components/HandwritingCanvas";
import type { InkStroke } from "@/app/api/handwriting/recognize/route";

interface HandwritingSearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectWord: (text: string) => void;
}

export function HandwritingSearchModal({
  isOpen,
  onClose,
  onSelectWord,
}: HandwritingSearchModalProps) {
  const canvasRef = useRef<HandwritingCanvasRef | null>(null);

  // Chuỗi chữ Hán đang ghép (ví dụ người dùng vẽ '你' rồi vẽ '好' -> ghép thành '你好')
  const [composedText, setComposedText] = useState("");
  // Danh sách chữ Hán ứng viên nhận diện được từ nét vẽ hiện tại
  const [candidates, setCandidates] = useState<string[]>([]);
  const [isRecognizing, setIsRecognizing] = useState(false);

  // Reset trạng thái khi mở modal
    // Reset trạng thái khi mở modal (dùng setTimeout để tránh cascading render của React 19)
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

  
  // Lắng nghe phím Escape để đóng modal
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  // Gọi API nhận dạng chữ viết tay (debounce 250ms sau khi nhấc bút)
  const recognizeTimerRef = useRef<NodeJS.Timeout | null>(null);

  const handleStrokesChange = useCallback((strokes: InkStroke[]) => {
    if (recognizeTimerRef.current) {
      clearTimeout(recognizeTimerRef.current);
    }

    if (strokes.length === 0) {
      setCandidates([]);
      setIsRecognizing(false);
      return;
    }

    setIsRecognizing(true);
    recognizeTimerRef.current = setTimeout(async () => {
      try {
        const res = await fetch("/api/handwriting/recognize", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ strokes, width: 280, height: 280 }),
        });
        const data = await res.json();
        setCandidates(data.candidates || []);
      } catch (err) {
        console.error("Lỗi nhận diện chữ viết tay:", err);
        setCandidates([]);
      } finally {
        setIsRecognizing(false);
      }
    }, 250);
  }, []);

  // Chọn 1 chữ Hán từ danh sách ứng viên
  const handlePickCandidate = (char: string) => {
    const updated = composedText + char;
    setComposedText(updated);
    // Xóa canvas để người dùng vẽ chữ kế tiếp
    canvasRef.current?.clear();
    setCandidates([]);
  };

  // Hoàn tác 1 nét vẽ
  const handleUndo = () => {
    canvasRef.current?.undo();
  };

  // Xóa toàn bộ nét trên canvas hiện tại
  const handleClearCanvas = () => {
    canvasRef.current?.clear();
    setCandidates([]);
  };

  // Xóa ký tự cuối cùng trong ô chuỗi đang ghép
  const handleBackspaceComposed = () => {
    setComposedText((prev) => prev.slice(0, -1));
  };

  // Hoàn tất tra cứu: gửi chuỗi chữ Hán ra trang từ điển
  const handleSubmit = () => {
    const query = composedText.trim();
    if (query) {
      onSelectWord(query);
      onClose();
    }
  };

  if (!isOpen) return null;

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs animate-in fade-in duration-150"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white rounded-3xl shadow-2xl w-full max-w-md border border-[#E2E8F0] overflow-hidden"
      >
        {/* HEADER MODAL */}
        <div className="flex items-center justify-between p-4 px-6 border-b border-[#F1F5F9] bg-[#F8FAFC]">
          <div>
            <h3 className="text-base font-bold text-[#0F172A] flex items-center gap-2">
              <span>✍️ Tra cứu bằng chữ viết tay</span>
            </h3>
            <p className="text-[12px] text-[#64748B]">
              Vẽ nét chữ Hán vào ô kẻ Mễ bên dưới
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#94A3B8] hover:text-[#0F172A] hover:bg-[#E2E8F0] transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* NỘI DUNG CHÍNH */}
        <div className="p-6 space-y-4">
          {/* Ô XEM TRƯỚC CHUỖI TỪ ĐANG GHÉP */}
          <div className="flex items-center justify-between p-3 rounded-2xl bg-[#F8FAFC] border border-[#E2E8F0]">
            <div className="flex items-center gap-2 overflow-x-auto">
              <span className="text-[13px] text-[#64748B] font-medium shrink-0">
                Từ đang nhập:
              </span>
              <span className="text-2xl font-bold text-[#1D4ED8] tracking-wider min-h-[32px] flex items-center">
                {composedText || (
                  <span className="text-sm font-normal text-[#94A3B8] italic">
                    (chọn ứng viên bên dưới)
                  </span>
                )}
              </span>
            </div>
            {composedText && (
              <button
                type="button"
                onClick={handleBackspaceComposed}
                className="px-2.5 py-1 text-[12px] font-semibold text-[#64748B] hover:text-[#DC2626] hover:bg-white rounded-lg border border-transparent hover:border-[#E2E8F0] transition-all"
                title="Xóa ký tự cuối"
              >
                ⌫ Xóa
              </button>
            )}
          </div>

          {/* KHUNG VẼ CANVAS Ô MỄ */}
          <div className="flex flex-col items-center">
            <HandwritingCanvas
              ref={canvasRef}
              width={280}
              height={280}
              onStrokesChange={handleStrokesChange}
            />

            {/* THANH CÔNG CỤ: HOÀN TÁC & XÓA Ô VẼ */}
            <div className="flex items-center justify-between w-[280px] mt-2.5 px-1">
              <button
                type="button"
                onClick={handleUndo}
                className="flex items-center gap-1 text-[13px] font-medium text-[#64748B] hover:text-[#0F172A] transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Hoàn tác nét</span>
              </button>
              <button
                type="button"
                onClick={handleClearCanvas}
                className="flex items-center gap-1 text-[13px] font-medium text-[#64748B] hover:text-[#DC2626] transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Xóa ô vẽ</span>
              </button>
            </div>
          </div>

          {/* DANH SÁCH ỨNG VIÊN NHẬN DIỆN ĐƯỢC */}
          <div className="space-y-1.5 pt-1">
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

            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 min-h-[46px]">
              {candidates.length > 0 ? (
                candidates.map((char, idx) => (
                  <button
                    key={`${char}-${idx}`}
                    type="button"
                    onClick={() => handlePickCandidate(char)}
                    className={`h-11 min-w-[44px] px-2 rounded-xl text-xl font-bold transition-all border flex items-center justify-center shrink-0 ${
                      idx === 0
                        ? "bg-[#EFF6FF] text-[#1D4ED8] border-[#1D4ED8] shadow-xs hover:bg-[#DBEAFE]"
                        : "bg-white text-[#0F172A] border-[#E2E8F0] hover:border-[#CBD5E1] hover:bg-[#F8FAFC]"
                    }`}
                  >
                    {char}
                  </button>
                ))
              ) : (
                <p className="text-[12px] text-[#94A3B8] italic py-2">
                  Vẽ nét chữ vào ô trên để xem các gợi ý chữ Hán
                </p>
              )}
            </div>
          </div>

          {/* NÚT HÀNH ĐỘNG TRA CỨU */}
          <div className="pt-2">
            <button
              type="button"
              onClick={handleSubmit}
              disabled={!composedText.trim()}
              className="w-full h-11 rounded-2xl bg-[#1D4ED8] hover:bg-[#1E40AF] disabled:opacity-40 disabled:hover:bg-[#1D4ED8] text-white font-bold text-[14px] flex items-center justify-center gap-2 shadow-xs transition-all cursor-pointer disabled:cursor-not-allowed"
            >
              <Search className="w-4 h-4" />
              <span>Tra từ này ngay</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}