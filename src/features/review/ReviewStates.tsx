"use client";

import Link from "next/link";
import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  Loader2,
  Search,
  Settings,
  Sparkles,
} from "lucide-react";
import { DailyTargetModal } from "@/components/DailyTargetModal";

export function ReviewLoadingState() {
  return (
    <div className="min-h-[60vh] flex flex-col items-center justify-center space-y-4">
      <Loader2 className="w-8 h-8 text-[#1D4ED8] animate-spin" />
      <p className="text-[14px] text-[#64748B]">Đang chuẩn bị hàng đợi ôn tập FSRS...</p>
    </div>
  );
}

export function ReviewErrorState({ error }: { error: string }) {
  return (
    <div role="alert" className="p-6 space-y-3">
      <p>{error}</p>
      <Link href="/account" className="text-[#1D4ED8] underline">
        Đăng nhập
      </Link>
      <button onClick={() => window.location.reload()} className="block underline">
        Thử lại
      </button>
    </div>
  );
}

export function ReviewEmptyDeckState({ deckName }: { deckName: string }) {
  return (
    <div className="max-w-md mx-auto my-12 p-8 bg-white rounded-3xl border border-[#E2E8F0] shadow-sm text-center space-y-6 animate-in fade-in duration-200">
      <div className="w-16 h-16 bg-[#EFF6FF] text-[#1D4ED8] rounded-2xl flex items-center justify-center mx-auto border border-[#BFDBFE]">
        <BookOpen className="w-8 h-8" />
      </div>

      <div className="space-y-2">
        <h2 className="text-2xl font-bold text-[#0F172A]">Bộ thẻ chưa có từ vựng</h2>
        <p className="text-[14px] text-[#64748B] leading-relaxed">
          Bộ thẻ <strong>{deckName}</strong> hiện chưa có từ nào. Bạn hãy tra cứu từ vựng trong Từ điển và bấm nút{" "}
          <strong>[+ Lưu vào bộ thẻ]</strong> để bắt đầu ôn tập nhé!
        </p>
      </div>

      <div className="pt-2 flex flex-col gap-3">
        <Link
          href="/dictionary"
          className="w-full py-3.5 rounded-2xl bg-[#1D4ED8] text-white font-semibold hover:bg-[#1E40AF] transition-all shadow-sm flex items-center justify-center gap-2 cursor-pointer"
        >
          <Search className="w-4 h-4" />
          <span>Đến Từ điển tra từ</span>
        </Link>

        <Link
          href="/decks"
          className="w-full py-3 rounded-2xl bg-white text-[#475569] font-medium hover:bg-[#F8FAFC] transition-colors border border-[#CBD5E1] flex items-center justify-center gap-2 cursor-pointer text-[14px]"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Quay lại danh sách Bộ thẻ</span>
        </Link>
      </div>
    </div>
  );
}

export function ReviewCompletedState({
  deckName,
  reviewedWordCount,
  reviewedCount,
  initialTotal,
  todayNewCount,
  dailyLimit,
  hasMoreNewWords,
  isAddingMore,
  isTargetModalOpen,
  onOpenTargetModal,
  onCloseTargetModal,
  onLearnMore,
  onSaveTarget,
}: {
  deckName: string;
  reviewedWordCount: number;
  reviewedCount: number;
  initialTotal: number;
  todayNewCount: number;
  dailyLimit: number;
  hasMoreNewWords: boolean;
  isAddingMore: boolean;
  isTargetModalOpen: boolean;
  onOpenTargetModal: () => void;
  onCloseTargetModal: () => void;
  onLearnMore: () => void;
  onSaveTarget: (limit: number) => void;
}) {
  return (
    <div className="max-w-md mx-auto my-12 p-8 bg-white rounded-3xl border border-[#E2E8F0] shadow-sm text-center space-y-6">
      <div className="w-16 h-16 bg-[#F0FDF4] text-[#16A34A] rounded-2xl flex items-center justify-center mx-auto border border-[#DCFCE7]">
        <CheckCircle2 className="w-8 h-8" />
      </div>

      <div className="space-y-2">
        <h2 className="text-2xl font-bold text-[#0F172A]">Xuất sắc! Đã hoàn thành!</h2>
        <p className="text-[14px] text-[#64748B] leading-relaxed">
          Hôm nay bạn đã ôn tập xong{" "}
          <span className="font-bold text-[#1D4ED8]">
            {reviewedWordCount > 0 ? reviewedWordCount : initialTotal}
          </span>{" "}
          từ{" "}
          {reviewedCount > 0 && (
            <span className="text-[#64748B]">({reviewedCount} lượt ôn)</span>
          )}{" "}
          trong bộ thẻ <strong>{deckName}</strong>. Tiến độ mục tiêu{" "}
          <strong>
            {Math.min(todayNewCount, dailyLimit)}/{dailyLimit}
          </strong>{" "}
          từ mới của hôm nay!
        </p>
      </div>

      <div className="pt-2 flex flex-col gap-3">
        {hasMoreNewWords ? (
          <button
            onClick={onLearnMore}
            disabled={isAddingMore}
            className="w-full py-3.5 rounded-2xl bg-[#1D4ED8] text-white font-semibold hover:bg-[#1E40AF] transition-all shadow-sm flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 min-h-[48px]"
          >
            {isAddingMore ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : (
              <Sparkles className="w-5 h-5" />
            )}
            <span>Học thêm 5 từ mới</span>
          </button>
        ) : (
          <div className="text-[13px] text-[#16A34A] bg-[#F0FDF4] p-3 rounded-xl border border-[#DCFCE7]">
            🎉 Chúc mừng! Bạn đã học hết toàn bộ từ mới trong bộ thẻ này.
          </div>
        )}

        <button
          onClick={onOpenTargetModal}
          className="w-full py-3 rounded-2xl bg-white text-[#0F172A] font-medium hover:bg-[#F8FAFC] transition-colors border border-[#CBD5E1] flex items-center justify-center gap-2 cursor-pointer shadow-2xs text-[14px]"
        >
          <Settings className="w-4 h-4 text-[#64748B]" />
          <span>Mục tiêu hiện tại: {dailyLimit} từ/ngày (Đổi)</span>
        </button>

        <Link
          href="/"
          className="w-full py-3 rounded-2xl bg-[#F8FAFC] text-[#475569] font-medium hover:bg-[#F1F5F9] transition-colors border border-[#E2E8F0] text-[14px]"
        >
          Về Trang chủ
        </Link>

        <Link
          href="/decks"
          className="w-full py-2.5 text-[#64748B] text-[13px] hover:text-[#0F172A] transition-colors"
        >
          Xem danh sách Bộ thẻ
        </Link>
      </div>

      <DailyTargetModal
        isOpen={isTargetModalOpen}
        onClose={onCloseTargetModal}
        currentLimit={dailyLimit}
        onSave={onSaveTarget}
      />
    </div>
  );
}
