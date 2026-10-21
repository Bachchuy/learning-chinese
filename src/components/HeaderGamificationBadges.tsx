"use client";

import React, { useState, useEffect, useTransition } from "react";
import { Flame, Target, CheckCircle2, Trophy } from "lucide-react";
import {
  DailyTargetModal,
  DAILY_LIMIT_STORAGE_KEY,
  DEFAULT_DAILY_LIMIT,
} from "@/components/DailyTargetModal";
import { getGamificationStats, type GamificationStats } from "@/server/actions/progress";

interface HeaderGamificationBadgesProps {
  initialStats?: GamificationStats;
  compact?: boolean; // Cho mobile hoặc khu vực hẹp
}

export function HeaderGamificationBadges({
  initialStats,
  compact = false,
}: HeaderGamificationBadgesProps) {
  const [stats, setStats] = useState<GamificationStats | null>(initialStats ?? null);
  const [dailyLimit, setDailyLimit] = useState<number>(DEFAULT_DAILY_LIMIT);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isPending, startTransition] = useTransition();

  // 1. Đọc hạn mức từ localStorage khi mount
  useEffect(() => {
    if (typeof window !== "undefined") {
      const stored = localStorage.getItem(DAILY_LIMIT_STORAGE_KEY);
      if (stored) {
        const val = parseInt(stored, 10);
        if (!isNaN(val) && val > 0) {
          setDailyLimit(val);
        }
      }
    }
  }, []);

  // 2. Tự động lấy stats nếu chưa được truyền từ server
  useEffect(() => {
    if (!initialStats) {
      startTransition(async () => {
        const res = await getGamificationStats();
        setStats(res);
      });
    }
  }, [initialStats]);

  const handleSaveLimit = (newLimit: number) => {
    setDailyLimit(newLimit);
  };

  const streakCount = stats?.streak.currentStreak ?? 0;
  const isActiveToday = stats?.streak.isActiveToday ?? false;
  const todayNewCount = stats?.todayNewCount ?? 0;
  const isGoalAchieved = todayNewCount >= dailyLimit;

  return (
    <>
      <div className="flex items-center gap-2">
        {/* 1. HUY HIỆU STREAK (CHUỖI HỌC) */}
        <div
          title={
            isActiveToday
              ? `🔥 Đã học ${streakCount} ngày liên tiếp! Hôm nay bạn đã duy trì chuỗi thành công.`
              : streakCount > 0
              ? `⚡ Chuỗi ${streakCount} ngày! Hãy học ít nhất 1 từ hôm nay để không bị đứt chuỗi.`
              : "Bắt đầu học ngay hôm nay để thắp sáng chuỗi ngày học liên tục!"
          }
          className={`flex items-center gap-1.5 px-2.5 py-1 sm:py-1.5 rounded-full border text-[12px] sm:text-[13px] font-semibold transition-all select-none cursor-default ${
            isActiveToday
              ? "bg-[#FFF7ED] border-[#FED7AA] text-[#EA580C] shadow-xs"
              : streakCount > 0
              ? "bg-[#F1F5F9] border-[#CBD5E1] text-[#475569]"
              : "bg-[#F8FAFC] border-[#E2E8F0] text-[#94A3B8]"
          }`}
        >
          <Flame
            className={`w-3.5 h-3.5 sm:w-4 sm:h-4 ${
              isActiveToday
                ? "text-[#EA580C] fill-[#EA580C] animate-pulse"
                : streakCount > 0
                ? "text-[#64748B]"
                : "text-[#94A3B8]"
            }`}
          />
          <span>{streakCount}</span>
          {!compact && (
            <span className="hidden md:inline font-medium text-[11px] opacity-85">
              ngày
            </span>
          )}
        </div>

        {/* 2. HUY HIỆU DAILY GOAL (MỤC TIÊU NGÀY) - BẤM VÀO ĐỂ ĐỔI MỤC TIÊU */}
        <button
          type="button"
          onClick={() => setIsModalOpen(true)}
          title={`Mục tiêu hôm nay: ${todayNewCount}/${dailyLimit} từ mới. Bấm để điều chỉnh mục tiêu.`}
          className={`group flex items-center gap-1.5 px-2.5 py-1 sm:py-1.5 rounded-full border text-[12px] sm:text-[13px] font-semibold transition-all select-none hover:opacity-90 active:scale-95 cursor-pointer ${
            isGoalAchieved
              ? "bg-[#F0FDF4] border-[#BBF7D0] text-[#15803D] shadow-xs"
              : "bg-[#EFF6FF] border-[#BFDBFE] text-[#1D4ED8]"
          }`}
        >
          {isGoalAchieved ? (
            <CheckCircle2 className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#15803D] fill-[#DCFCE7]" />
          ) : (
            <Target className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#1D4ED8] group-hover:rotate-45 transition-transform duration-200" />
          )}

          <span>
            {todayNewCount}/{dailyLimit}
          </span>
          {!compact && (
            <span className="hidden md:inline font-medium text-[11px] opacity-85">
              từ mới
            </span>
          )}
        </button>
      </div>

      {/* MODAL CÀI ĐẶT MỤC TIÊU NGÀY */}
      <DailyTargetModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        currentLimit={dailyLimit}
        onSave={handleSaveLimit}
      />
    </>
  );
}
