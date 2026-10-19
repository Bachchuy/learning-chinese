"use client";

import React, { useState, useEffect, useCallback } from "react";
import { X, Sprout, BookOpen, Zap, Check, Target } from "lucide-react";

export const DAILY_LIMIT_STORAGE_KEY = "chinese_tutor_daily_limit";
export const DEFAULT_DAILY_LIMIT = 10;

interface DailyTargetModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentLimit: number;
  onSave: (newLimit: number) => void;
}

function DailyTargetModalDialog({
  onClose,
  currentLimit,
  onSave,
}: {
  onClose: () => void;
  currentLimit: number;
  onSave: (newLimit: number) => void;
}) {
  const [selectedLimit, setSelectedLimit] = useState(currentLimit);

  const handleClose = useCallback(() => {
    onClose();
  }, [onClose]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") handleClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [handleClose]);

  const handleApply = () => {
    if (typeof window !== "undefined") {
      localStorage.setItem(DAILY_LIMIT_STORAGE_KEY, selectedLimit.toString());
    }
    onSave(selectedLimit);
    onClose();
  };

  const getTier = (val: number) => {
    if (val <= 15) return "starter";
    if (val <= 25) return "balanced";
    return "accelerated";
  };

  const activeTier = getTier(selectedLimit);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45 backdrop-blur-xs transition-opacity animate-in fade-in duration-200">
      <div
        className="w-full max-w-lg bg-white rounded-3xl shadow-2xl border border-[#E2E8F0] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header Modal */}
        <div className="flex items-center justify-between p-6 border-b border-[#F1F5F9] bg-[#F8FAFC]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[#EFF6FF] text-[#1D4ED8] flex items-center justify-center border border-[#BFDBFE]">
              <Target className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-[#0F172A] text-lg">
                Mỗi ngày nên học bao nhiêu từ?
              </h3>
              <p className="text-[13px] text-[#64748B]">
                Cân đối tốc độ nạp từ mới để tránh quá tải ôn tập FSRS
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl text-[#94A3B8] hover:text-[#0F172A] hover:bg-[#F1F5F9] transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Nội dung danh sách 3 nhóm tốc độ */}
        <div className="p-6 space-y-3.5 max-h-[70vh] overflow-y-auto">
          {/* Nhóm 1: 10–15 từ/ngày */}
          <div
            onClick={() => setSelectedLimit(selectedLimit === 15 ? 15 : 10)}
            className={`p-4 rounded-2xl border transition-all cursor-pointer ${
              activeTier === "starter"
                ? "bg-[#F0F9FF] border-[#38BDF8] ring-2 ring-[#0284C7]/20 shadow-xs"
                : "bg-white border-[#E2E8F0] hover:border-[#CBD5E1]"
            }`}
          >
            <div className="flex items-start gap-3.5">
              <div className="w-11 h-11 rounded-xl bg-[#E0F2FE] text-[#0284C7] flex items-center justify-center shrink-0">
                <Sprout className="w-6 h-6" />
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-bold text-[#0F172A] text-[16px]">
                    10–15 từ/ngày
                  </span>
                  <span className="text-[11px] font-semibold text-[#15803D] bg-[#DCFCE7] border border-[#BBF7D0] px-2.5 py-0.5 rounded-full">
                    Mức khởi đầu đề xuất
                  </span>
                </div>
                <p className="text-[13px] text-[#64748B] mt-1 leading-relaxed">
                  Phù hợp khi đang củng cố nền tảng và cần học sâu. Duy trì lượng
                  ôn tập 30–50 thẻ/ngày rất bền vững.
                </p>

                {/* Nút chọn nhanh số cụ thể */}
                <div className="mt-3 flex items-center gap-2">
                  {[10, 15].map((val) => (
                    <button
                      key={val}
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedLimit(val);
                      }}
                      className={`px-3 py-1 rounded-lg text-[12px] font-semibold transition-all ${
                        selectedLimit === val
                          ? "bg-[#0284C7] text-white shadow-xs"
                          : "bg-white text-[#475569] border border-[#CBD5E1] hover:bg-[#F8FAFC]"
                      }`}
                    >
                      {val} từ
                    </button>
                  ))}
                </div>
              </div>

              {activeTier === "starter" && (
                <div className="w-5 h-5 rounded-full bg-[#0284C7] text-white flex items-center justify-center shrink-0 mt-0.5">
                  <Check className="w-3.5 h-3.5 stroke-[3]" />
                </div>
              )}
            </div>
          </div>

          {/* Nhóm 2: 15–25 từ/ngày */}
          <div
            onClick={() => setSelectedLimit(selectedLimit === 25 ? 25 : 20)}
            className={`p-4 rounded-2xl border transition-all cursor-pointer ${
              activeTier === "balanced"
                ? "bg-[#FFFBEB] border-[#FBBF24] ring-2 ring-[#D97706]/20 shadow-xs"
                : "bg-white border-[#E2E8F0] hover:border-[#CBD5E1]"
            }`}
          >
            <div className="flex items-start gap-3.5">
              <div className="w-11 h-11 rounded-xl bg-[#FEF3C7] text-[#D97706] flex items-center justify-center shrink-0">
                <BookOpen className="w-6 h-6" />
              </div>

              <div className="flex-1 min-w-0">
                <span className="font-bold text-[#0F172A] text-[16px]">
                  15–25 từ/ngày
                </span>
                <p className="text-[13px] text-[#64748B] mt-1 leading-relaxed">
                  Có thể thử khi đã duy trì ôn tập tốt và ít quên từ cũ. Yêu cầu
                  dành khoảng 20–30 phút ôn luyện mỗi ngày.
                </p>

                {/* Nút chọn nhanh số cụ thể */}
                <div className="mt-3 flex items-center gap-2">
                  {[20, 25].map((val) => (
                    <button
                      key={val}
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedLimit(val);
                      }}
                      className={`px-3 py-1 rounded-lg text-[12px] font-semibold transition-all ${
                        selectedLimit === val
                          ? "bg-[#D97706] text-white shadow-xs"
                          : "bg-white text-[#475569] border border-[#CBD5E1] hover:bg-[#F8FAFC]"
                      }`}
                    >
                      {val} từ
                    </button>
                  ))}
                </div>
              </div>

              {activeTier === "balanced" && (
                <div className="w-5 h-5 rounded-full bg-[#D97706] text-white flex items-center justify-center shrink-0 mt-0.5">
                  <Check className="w-3.5 h-3.5 stroke-[3]" />
                </div>
              )}
            </div>
          </div>

          {/* Nhóm 3: 30–50+ từ/ngày */}
          <div
            onClick={() => setSelectedLimit(selectedLimit === 50 ? 50 : 30)}
            className={`p-4 rounded-2xl border transition-all cursor-pointer ${
              activeTier === "accelerated"
                ? "bg-[#FAF5FF] border-[#C084FC] ring-2 ring-[#9333EA]/20 shadow-xs"
                : "bg-white border-[#E2E8F0] hover:border-[#CBD5E1]"
            }`}
          >
            <div className="flex items-start gap-3.5">
              <div className="w-11 h-11 rounded-xl bg-[#F3E8FF] text-[#9333EA] flex items-center justify-center shrink-0">
                <Zap className="w-6 h-6" />
              </div>

              <div className="flex-1 min-w-0">
                <span className="font-bold text-[#0F172A] text-[16px]">
                  30–50+ từ/ngày
                </span>
                <p className="text-[13px] text-[#64748B] mt-1 leading-relaxed">
                  Có thể dùng khi học tăng tốc, nhưng dễ tạo lượng ôn tập lớn nếu
                  khả năng ghi nhớ chưa theo kịp.
                </p>

                {/* Nút chọn nhanh số cụ thể */}
                <div className="mt-3 flex items-center gap-2">
                  {[30, 50].map((val) => (
                    <button
                      key={val}
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedLimit(val);
                      }}
                      className={`px-3 py-1 rounded-lg text-[12px] font-semibold transition-all ${
                        selectedLimit === val
                          ? "bg-[#9333EA] text-white shadow-xs"
                          : "bg-white text-[#475569] border border-[#CBD5E1] hover:bg-[#F8FAFC]"
                      }`}
                    >
                      {val} từ
                    </button>
                  ))}
                </div>
              </div>

              {activeTier === "accelerated" && (
                <div className="w-5 h-5 rounded-full bg-[#9333EA] text-white flex items-center justify-center shrink-0 mt-0.5">
                  <Check className="w-3.5 h-3.5 stroke-[3]" />
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="p-5 border-t border-[#F1F5F9] bg-[#F8FAFC] flex items-center justify-between">
          <div className="text-[13px] text-[#475569]">
            Mục tiêu hiện tại:{" "}
            <strong className="text-[#0F172A]">{selectedLimit} từ/ngày</strong>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl border border-[#CBD5E1] hover:bg-white text-[#475569] text-[14px] font-medium transition-colors"
            >
              Hủy
            </button>
            <button
              type="button"
              onClick={handleApply}
              className="px-5 py-2.5 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-[14px] font-semibold transition-colors shadow-sm"
            >
              Áp dụng
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export function DailyTargetModal({
  isOpen,
  onClose,
  currentLimit,
  onSave,
}: DailyTargetModalProps) {
  if (!isOpen) return null;
  return (
    <DailyTargetModalDialog
      onClose={onClose}
      currentLimit={currentLimit}
      onSave={onSave}
    />
  );
}
