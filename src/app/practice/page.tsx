"use client";

import React from "react";
import Link from "next/link";
import {
  Gamepad2,
  Sparkles,
  Puzzle,
  PenTool,
  HelpCircle,
  Headphones,
  ArrowRight,
  BookOpen,
  Flame,
  CheckCircle2,
} from "lucide-react";

export default function PracticeHubPage() {
  return (
    <div className="space-y-8 max-w-5xl mx-auto pb-12 animate-in fade-in duration-200">
      {/* 1. HERO HEADER */}
      <div className="bg-linear-to-br from-[#1D4ED8] to-[#1E40AF] rounded-3xl p-6 sm:p-8 text-white shadow-md relative overflow-hidden">
        {/* Họa tiết nền trang trí */}
        <div className="absolute -right-8 -bottom-8 text-white/10 font-bold text-9xl select-none pointer-events-none">
          练
        </div>

        <div className="relative z-10 space-y-3 max-w-2xl">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 backdrop-blur-xs text-[12px] font-semibold text-white border border-white/20">
            <Sparkles className="w-3.5 h-3.5 text-yellow-300" />
            <span>Trung tâm Luyện tập Tương tác • HSK 1</span>
          </div>

          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
            Rèn luyện Phản xạ & Ngữ pháp
          </h1>

          <p className="text-blue-100 text-[14px] sm:text-[15px] leading-relaxed">
            Học qua các trò chơi tương tác sinh động: kéo ghép câu, xem thứ tự nét bút, đố vui điền từ và luyện tai nghe phân biệt thanh điệu.
          </p>
        </div>

        {/* Thống kê nhanh */}
        <div className="relative z-10 grid grid-cols-2 sm:grid-cols-3 gap-3 pt-6 mt-6 border-t border-white/15">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
              <BookOpen className="w-4 h-4 text-white" />
            </div>
            <div>
              <div className="text-[11px] text-blue-200">Kho câu mẫu</div>
              <div className="font-bold text-[16px] text-white">150+ câu</div>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
              <Gamepad2 className="w-4 h-4 text-white" />
            </div>
            <div>
              <div className="text-[11px] text-blue-200">Chế độ chơi</div>
              <div className="font-bold text-[16px] text-white">4 phân hệ</div>
            </div>
          </div>

          <div className="hidden sm:flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
              <Flame className="w-4 h-4 text-amber-300" />
            </div>
            <div>
              <div className="text-[11px] text-blue-200">Độ chuẩn xác</div>
              <div className="font-bold text-[16px] text-white">HSK 2.0</div>
            </div>
          </div>
        </div>
      </div>

      {/* 2. DANH SÁCH CÁC CHẾ ĐỘ LUYỆN TẬP */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-[#0F172A] flex items-center gap-2">
            <span>Chọn hình thức luyện tập</span>
          </h2>
          <span className="text-[13px] text-[#64748B]">
            Cấp độ: <strong className="text-[#1D4ED8]">HSK Cấp 1</strong>
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
          {/* CHẾ ĐỘ 1: SẮP XẾP GHÉP CÂU (ACTIVE) */}
          <div className="bg-white rounded-3xl border-2 border-[#BFDBFE] p-6 shadow-xs hover:shadow-md transition-all flex flex-col justify-between group">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="w-12 h-12 rounded-2xl bg-[#EFF6FF] text-[#1D4ED8] flex items-center justify-center border border-[#BFDBFE] group-hover:scale-105 transition-transform">
                  <Puzzle className="w-6 h-6" />
                </div>
                <span className="px-3 py-1 rounded-full text-[12px] font-semibold bg-[#DCFCE7] text-[#15803D] border border-[#BBF7D0] flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Sẵn sàng chơi
                </span>
              </div>

              <div>
                <h3 className="text-xl font-bold text-[#0F172A] group-hover:text-[#1D4ED8] transition-colors">
                  Sắp xếp ghép câu (Sentence Builder)
                </h3>
                <p className="text-[14px] text-[#64748B] mt-1.5 leading-relaxed">
                  Bấm chọn và sắp xếp các mảnh từ xáo trộn để tạo thành câu hoàn chỉnh đúng trật tự ngữ pháp tiếng Trung (S-V-O, trạng từ, vị trí thời gian).
                </p>
              </div>

              <div className="flex flex-wrap gap-2 pt-1">
                <span className="px-2.5 py-1 rounded-lg bg-[#F1F5F9] text-[#475569] text-[12px] font-medium">
                  🧩 10 câu / lượt
                </span>
                <span className="px-2.5 py-1 rounded-lg bg-[#F1F5F9] text-[#475569] text-[12px] font-medium">
                  🔊 Âm thanh mẫu
                </span>
                <span className="px-2.5 py-1 rounded-lg bg-[#F1F5F9] text-[#475569] text-[12px] font-medium">
                  🇻🇳 Dịch nghĩa
                </span>
              </div>
            </div>

            <div className="pt-6 mt-4 border-t border-[#F1F5F9]">
              <Link
                href="/practice/sentence"
                className="w-full py-3.5 px-5 rounded-2xl bg-[#1D4ED8] hover:bg-[#1E40AF] text-white font-bold text-[14px] flex items-center justify-center gap-2 shadow-xs transition-colors"
              >
                <span>Bắt đầu ghép câu ngay</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>

          {/* CHẾ ĐỘ 2: NÉT BÚT THUẬN & TẬP VIẾT (ACTIVE) */}
          <div className="bg-white rounded-3xl border border-[#E2E8F0] p-6 shadow-xs hover:shadow-md transition-all flex flex-col justify-between group">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="w-12 h-12 rounded-2xl bg-[#F0FDF4] text-[#16A34A] flex items-center justify-center border border-[#DCFCE7] group-hover:scale-105 transition-transform">
                  <PenTool className="w-6 h-6" />
                </div>
                <span className="px-3 py-1 rounded-full text-[12px] font-semibold bg-[#DCFCE7] text-[#15803D] border border-[#BBF7D0] flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Sẵn sàng
                </span>
              </div>

              <div>
                <h3 className="text-xl font-bold text-[#0F172A] group-hover:text-[#16A34A] transition-colors">
                  Nét bút thuận & Tập viết chữ Hán
                </h3>
                <p className="text-[14px] text-[#64748B] mt-1.5 leading-relaxed">
                  Xem hoạt hình từng nét viết theo chuẩn quốc gia, đếm số nét, viết thử trên ô chữ và làm Quiz kiểm tra khả năng nhớ nét chữ.
                </p>
              </div>

              <div className="flex flex-wrap gap-2 pt-1">
                <span className="px-2.5 py-1 rounded-lg bg-[#F1F5F9] text-[#475569] text-[12px] font-medium">
                  ✍️ Ô kẻ chữ 
                </span>
                <span className="px-2.5 py-1 rounded-lg bg-[#F1F5F9] text-[#475569] text-[12px] font-medium">
                  🎬 Hoạt hình nét bút
                </span>
                <span className="px-2.5 py-1 rounded-lg bg-[#F1F5F9] text-[#475569] text-[12px] font-medium">
                  🎯 Quiz thứ tự nét
                </span>
              </div>
            </div>

            <div className="pt-6 mt-4 border-t border-[#F1F5F9]">
              <Link
                href="/dictionary"
                className="w-full py-3.5 px-5 rounded-2xl bg-white hover:bg-[#F8FAFC] text-[#0F172A] border border-[#CBD5E1] font-bold text-[14px] flex items-center justify-center gap-2 transition-colors"
              >
                <span>Tra từ & Tập viết tại Từ điển</span>
                <ArrowRight className="w-4 h-4 text-[#64748B]" />
              </Link>
            </div>
          </div>

          {/* CHẾ ĐỘ 3: ĐIỀN TỪ VÀO CHỖ TRỐNG (ACTIVE) */}
          <div className="bg-white rounded-3xl border border-[#E2E8F0] hover:border-[#BFDBFE] p-6 shadow-xs hover:shadow-md transition-all flex flex-col justify-between group">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="w-12 h-12 rounded-2xl bg-[#EFF6FF] text-[#1D4ED8] flex items-center justify-center border border-[#BFDBFE] group-hover:scale-105 transition-transform">
                  <HelpCircle className="w-6 h-6" />
                </div>
                <span className="px-3 py-1 rounded-full text-[12px] font-semibold bg-[#DCFCE7] text-[#15803D] border border-[#BBF7D0] flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Sẵn sàng chơi
                </span>
              </div>

              <div>
                <h3 className="text-xl font-bold text-[#0F172A] group-hover:text-[#1D4ED8] transition-colors">
                  Điền từ vào chỗ trống (Fill-in-the-Blank)
                </h3>
                <p className="text-[14px] text-[#64748B] mt-1.5 leading-relaxed">
                  Đọc câu tình huống bị khuyết một từ vựng và chọn đáp án chính xác nhất trong 4 từ gợi ý để củng cố ngữ cảnh sử dụng từ.
                </p>
              </div>

              <div className="flex flex-wrap gap-2 pt-1">
                <span className="px-2.5 py-1 rounded-lg bg-[#F1F5F9] text-[#475569] text-[12px] font-medium">
                  📖 Đọc hiểu ngữ cảnh
                </span>
                <span className="px-2.5 py-1 rounded-lg bg-[#F1F5F9] text-[#475569] text-[12px] font-medium">
                  📝 Trắc nghiệm 4 đáp án
                </span>
                <span className="px-2.5 py-1 rounded-lg bg-[#F1F5F9] text-[#475569] text-[12px] font-medium">
                  💡 Gợi ý Pinyin
                </span>
              </div>
            </div>

            <div className="pt-6 mt-4 border-t border-[#F1F5F9]">
              <Link
                href="/practice/fill-blank"
                className="w-full py-3.5 px-5 rounded-2xl bg-[#1D4ED8] hover:bg-[#1E40AF] text-white font-bold text-[14px] flex items-center justify-center gap-2 shadow-xs transition-colors"
              >
                <span>Bắt đầu điền từ ngay</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>

          {/* CHẾ ĐỘ 4: NGHE & NHẬN DIỆN ÂM (ACTIVE) */}
          <div className="bg-white rounded-3xl border border-[#E2E8F0] hover:border-[#BFDBFE] p-6 shadow-xs hover:shadow-md transition-all flex flex-col justify-between group">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="w-12 h-12 rounded-2xl bg-[#EFF6FF] text-[#1D4ED8] flex items-center justify-center border border-[#BFDBFE] group-hover:scale-105 transition-transform">
                  <Headphones className="w-6 h-6" />
                </div>
                <span className="px-3 py-1 rounded-full text-[12px] font-semibold bg-[#DCFCE7] text-[#15803D] border border-[#BBF7D0] flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Sẵn sàng chơi
                </span>
              </div>

              <div>
                <h3 className="text-xl font-bold text-[#0F172A] group-hover:text-[#1D4ED8] transition-colors">
                  Nghe & Nhận diện âm (Listening Practice)
                </h3>
                <p className="text-[14px] text-[#64748B] mt-1.5 leading-relaxed">
                  Luyện kỹ năng nghe nhận biết thanh điệu, chọn chữ Hán tương ứng, hỗ trợ nghe lại vô hạn và chỉnh tốc độ đọc 0.75x / 1.0x.
                </p>
              </div>

              <div className="flex flex-wrap gap-2 pt-1">
                <span className="px-2.5 py-1 rounded-lg bg-[#F1F5F9] text-[#475569] text-[12px] font-medium">
                  🎧 Luyện tai nghe
                </span>
                <span className="px-2.5 py-1 rounded-lg bg-[#F1F5F9] text-[#475569] text-[12px] font-medium">
                  🔊 Chỉnh tốc độ đọc
                </span>
                <span className="px-2.5 py-1 rounded-lg bg-[#F1F5F9] text-[#475569] text-[12px] font-medium">
                  🇻🇳 Khắc sâu Hán-Việt
                </span>
              </div>
            </div>

            <div className="pt-6 mt-4 border-t border-[#F1F5F9]">
              <Link
                href="/practice/listening"
                className="w-full py-3.5 px-5 rounded-2xl bg-[#1D4ED8] hover:bg-[#1E40AF] text-white font-bold text-[14px] flex items-center justify-center gap-2 shadow-xs transition-colors"
              >
                <span>Bắt đầu luyện nghe ngay</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
