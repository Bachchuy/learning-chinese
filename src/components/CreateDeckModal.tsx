"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import { X, Loader2, FolderPlus } from "lucide-react";
import { createDeck } from "@/server/actions/decks";

interface CreateDeckModalProps {
  isOpen: boolean;
  onClose: () => void;
}

// Component CreateDeckModal là một modal để tạo bộ thẻ mới. Nó nhận props isOpen để xác định xem modal có hiển thị hay không, và onClose để đóng modal.
export function CreateDeckModal({ isOpen, onClose }: CreateDeckModalProps) {
  const [name, setName] = useState(""); // State để lưu tên bộ thẻ nhập vào
  const [description, setDescription] = useState("");  // State để lưu mô tả bộ thẻ nhập vào
  const [isSubmitting, setIsSubmitting] = useState(false);  // State để theo dõi trạng thái gửi form (đang gửi hay không)
  const [error, setError] = useState<string | null>(null);  // State để lưu thông báo lỗi nếu có, ban đầu là null (không có lỗi)
  const inputRef = useRef<HTMLInputElement>(null);  // Ref để tham chiếu đến ô nhập tên bộ thẻ, giúp focus vào ô này khi modal mở lên

  // Focus vào ô tên khi modal mở lên, và lắng nghe phím Escape để đóng
    // Hàm đóng và reset form sạch sẽ
  const handleClose = useCallback(() => {
    setName("");
    setDescription("");
    setError(null);
    onClose();
  }, [onClose]);

  // Focus vào ô tên khi modal mở lên và lắng nghe phím Escape
  useEffect(() => {
    if (!isOpen) return;

    inputRef.current?.focus();

    const handleKeyDown = (e: KeyboardEvent) => {  // Lắng nghe sự kiện nhấn phím
      if (e.key === "Escape") handleClose(); // Nếu nhấn phím Escape, gọi hàm handleClose để đóng modal
    };
    window.addEventListener("keydown", handleKeyDown);  // Thêm sự kiện lắng nghe phím nhấn vào window
    return () => window.removeEventListener("keydown", handleKeyDown);  // Cleanup: loại bỏ sự kiện lắng nghe khi component unmount hoặc khi isOpen thay đổi
  }, [isOpen, handleClose]);

  if (!isOpen) return null;  // Nếu modal không mở, không render gì cả

  // Hàm xử lý khi submit form tạo bộ thẻ
  const handleSubmit = async (e: React.FormEvent) => {  
    e.preventDefault();  // Ngăn chặn hành vi mặc định của form (reload trang)-nghĩa là khi người dùng nhấn Enter hoặc click nút submit, trang sẽ không reload lại
    //tại sao không cho reload trang? Vì chúng ta muốn xử lý việc tạo bộ thẻ bằng JavaScript và hiển thị thông báo lỗi nếu có, thay vì reload lại trang.
    if (!name.trim()) {  // Nếu tên bộ thẻ trống (sau khi loại bỏ khoảng trắng đầu và cuối), hiển thị thông báo lỗi và không gửi form
      setError("Vui lòng nhập tên bộ thẻ");
      return;
    }

    setIsSubmitting(true);  
    setError(null);

    try {
      const res = await createDeck(name, description);  // Gọi hàm createDeck để tạo bộ thẻ mới, truyền vào tên và mô tả
      if (res.success) {  // Nếu tạo bộ thẻ thành công, reset form và đóng modal
        setName("");
        setDescription("");
        setError(null);
        onClose();
      } else {
        setError(res.error || "Không thể tạo bộ thẻ lúc này");  // Nếu có lỗi xảy ra, hiển thị thông báo lỗi từ server hoặc thông báo mặc định
      }
    } catch (err) {
      console.error("Lỗi submit modal:", err);  // Ghi log lỗi ra console để dễ dàng debug
      setError("Đã xảy ra lỗi không mong muốn");  // Hiển thị thông báo lỗi chung nếu có lỗi không mong muốn xảy ra
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs transition-opacity animate-in fade-in duration-200">
      {/* Vùng hộp thoại Modal */}
      <div 
        className="w-full max-w-md bg-white rounded-2xl shadow-xl border border-[#E2E8F0] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header Modal */}
        <div className="flex items-center justify-between p-5 border-b border-[#F1F5F9] bg-[#F8FAFC]">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#EFF6FF] text-[#1D4ED8] flex items-center justify-center">
              <FolderPlus className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-[#0F172A] text-[16px]">Tạo bộ thẻ mới</h3>
              <p className="text-[12px] text-[#64748B]">Tạo chủ đề riêng để gom từ vựng ôn tập</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#94A3B8] hover:text-[#0F172A] hover:bg-[#F1F5F9] transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form nhập liệu */}
        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {error && (
            <div className="p-3 text-[13px] text-red-600 bg-red-50 border border-red-200 rounded-xl">
              {error}
            </div>
          )}

          {/* Ô nhập tên bộ thẻ */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="text-[13px] font-semibold text-[#0F172A]">
                Tên bộ thẻ <span className="text-red-500">*</span>
              </label>
              <span className="text-[11px] text-[#94A3B8]">
                {name.length}/50
              </span>
            </div>
            <input
              ref={inputRef}
              type="text"
              value={name}
              maxLength={50}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ví dụ: Từ vựng Du lịch, Đồ ăn, Giao tiếp..."
              className="w-full h-11 px-3.5 rounded-xl border border-[#CBD5E1] focus:border-[#1D4ED8] focus:ring-4 focus:ring-[#1D4ED8]/10 outline-none text-[14px] text-[#0F172A] placeholder:text-[#94A3B8] transition-all"
            />
          </div>

          {/* Ô nhập mô tả */}
          <div className="space-y-1.5">
            <label className="text-[13px] font-semibold text-[#0F172A]">
              Mô tả ngắn <span className="text-[12px] font-normal text-[#64748B]">(Tùy chọn)</span>
            </label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
              placeholder="Ghi chú mục đích của bộ thẻ này..."
              className="w-full p-3 rounded-xl border border-[#CBD5E1] focus:border-[#1D4ED8] focus:ring-4 focus:ring-[#1D4ED8]/10 outline-none text-[14px] text-[#0F172A] placeholder:text-[#94A3B8] resize-none transition-all"
            />
          </div>

          {/* Nút hành động */}
          <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#F1F5F9]">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="px-4 py-2 rounded-xl text-[14px] font-medium text-[#64748B] hover:text-[#0F172A] hover:bg-[#F1F5F9] transition-colors"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={isSubmitting || !name.trim()}
              className="inline-flex items-center justify-center gap-2 px-5 py-2 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] disabled:bg-[#CBD5E1] text-white text-[14px] font-semibold shadow-xs transition-colors"
            >
              {isSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>{isSubmitting ? "Đang tạo..." : "Tạo bộ thẻ"}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}