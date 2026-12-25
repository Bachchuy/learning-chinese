"use client";

import React, { useState, useEffect, useTransition, useRef, useSyncExternalStore } from "react";
import Link from "next/link";
import { Flame, Target, CheckCircle2, Sparkles, ChevronRight, X } from "lucide-react";
import {
  DailyTargetModal,
  DAILY_LIMIT_STORAGE_KEY,
  DEFAULT_DAILY_LIMIT,
} from "@/components/DailyTargetModal";
import { getGamificationStats, type GamificationStats } from "@/server/actions/progress";
import { getWeeklyStreakDays, type StreakDayItem } from "@/core/streak";

// Subscribe vào sự thay đổi của localStorage và custom event
function subscribeToDailyLimit(callback: () => void) {
  if (typeof window === "undefined") return () => {};
  window.addEventListener("storage", callback);
  window.addEventListener("dailyLimitChange", callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener("dailyLimitChange", callback);
  };
}

// Lấy giá trị limit hiện tại an toàn
function getDailyLimitSnapshot(): number {
  if (typeof window === "undefined") return DEFAULT_DAILY_LIMIT;
  try {
    const stored = localStorage.getItem(DAILY_LIMIT_STORAGE_KEY);
    if (stored) {
      const val = parseInt(stored, 10);
      if (!isNaN(val) && val > 0) return val;
    }
  } catch {
    // Fallback nếu browser block localStorage
  }
  return DEFAULT_DAILY_LIMIT;
}

function getDailyLimitServerSnapshot(): number {
  return DEFAULT_DAILY_LIMIT;
}

interface HeaderGamificationBadgesProps {
  initialStats?: GamificationStats;
  compact?: boolean; // Cho mobile hoặc khu vực hẹp
}

export function HeaderGamificationBadges({
  initialStats,
  compact = false,
}: HeaderGamificationBadgesProps) {
  const [stats, setStats] = useState<GamificationStats | null>(initialStats ?? null);
  const [isGoalModalOpen, setIsGoalModalOpen] = useState(false);
  const [isStreakPopoverOpen, setIsStreakPopoverOpen] = useState(false);
  const [, startTransition] = useTransition();

  // Sử dụng useSyncExternalStore để đọc localStorage không gây cascading renders hoặc hydration mismatch
  const dailyLimit = useSyncExternalStore(
    subscribeToDailyLimit,
    getDailyLimitSnapshot,
    getDailyLimitServerSnapshot
  );

  const popoverRef = useRef<HTMLDivElement>(null);
  const streakButtonRef = useRef<HTMLButtonElement>(null);

  // 1. Tự động lấy stats nếu chưa được truyền từ server
  useEffect(() => {
    if (!initialStats) {
      startTransition(async () => {
        const res = await getGamificationStats();
        setStats(res);
      });
    }
  }, [initialStats]);

  const handleSaveLimit = (newLimit: number) => {
    if (typeof window !== "undefined") {
      localStorage.setItem(DAILY_LIMIT_STORAGE_KEY, newLimit.toString());
      window.dispatchEvent(new Event("dailyLimitChange"));
    }
  };

  // 3. Đóng popover khi click ra ngoài hoặc bấm Escape
  useEffect(() => {
    if (!isStreakPopoverOpen) return;

    const handleClickOutside = (e: MouseEvent) => {
      if (
        popoverRef.current &&
        !popoverRef.current.contains(e.target as Node) &&
        streakButtonRef.current &&
        !streakButtonRef.current.contains(e.target as Node)
      ) {
        setIsStreakPopoverOpen(false);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsStreakPopoverOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isStreakPopoverOpen]);

  const streakCount = stats?.streak.currentStreak ?? 0;
  const isActiveToday = stats?.streak.isActiveToday ?? false;
  const todayNewCount = stats?.todayNewCount ?? 0;
  const isGoalAchieved = todayNewCount >= dailyLimit;

  // Danh sách 7 ngày trong tuần theo phong cách Duolingo Streak Calendar
  const weeklyDays: StreakDayItem[] = getWeeklyStreakDays(
    stats?.streak.learnedDates ?? [],
    new Date()
  );

  return (
    <>
      <div className="relative flex items-center gap-2">
        {/* 1. HUY HIỆU STREAK (CHUỖI HỌC) - BẤM ĐỂ MỞ LỊCH TUẦN PHONG CÁCH DUOLINGO */}
        <button
          ref={streakButtonRef}
          type="button"
          onClick={() => setIsStreakPopoverOpen((prev) => !prev)}
          title="Bấm để xem lịch chuỗi học tập 7 ngày"
          aria-expanded={isStreakPopoverOpen}
          className={`group flex items-center gap-1.5 px-2.5 py-1 sm:py-1.5 rounded-full border text-[12px] sm:text-[13px] font-semibold transition-all select-none cursor-pointer hover:shadow-xs active:scale-95 ${
            isActiveToday
              ? "bg-[#FFF7ED] border-[#FED7AA] text-[#EA580C]"
              : streakCount > 0
              ? "bg-[#F1F5F9] border-[#CBD5E1] text-[#475569] hover:bg-[#E2E8F0]"
              : "bg-[#F8FAFC] border-[#E2E8F0] text-[#94A3B8] hover:bg-[#F1F5F9]"
          }`}
        >
          <Flame
            className={`w-3.5 h-3.5 sm:w-4 sm:h-4 transition-transform group-hover:scale-110 ${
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
        </button>

        {/* POPOVER LỊCH TUẦN PHONG CÁCH DUOLINGO */}
        {isStreakPopoverOpen && (
          <div
            ref={popoverRef}
            className="absolute right-0 top-full mt-2 w-80 sm:w-88 bg-white rounded-2xl border border-[#E2E8F0] shadow-xl p-5 z-50 animate-in fade-in zoom-in-95 duration-150"
          >
            {/* Header Popover */}
            <div className="flex items-center justify-between pb-3 border-b border-[#F1F5F9]">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-full bg-[#FFF7ED] flex items-center justify-center border border-[#FED7AA]">
                  <Flame className="w-4 h-4 text-[#EA580C] fill-[#EA580C]" />
                </div>
                <div>
                  <h4 className="text-[14px] font-bold text-[#0F172A] leading-tight">
                    Chuỗi học liên tục
                  </h4>
                  <p className="text-[11px] text-[#64748B] leading-none mt-0.5">
                    Thói quen nhỏ, thành công lớn
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsStreakPopoverOpen(false)}
                className="w-7 h-7 rounded-lg text-[#94A3B8] hover:text-[#0F172A] hover:bg-[#F1F5F9] flex items-center justify-center transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Streak Counter Big Display */}
            <div className="py-4 text-center">
              <div className="inline-flex items-baseline gap-1.5">
                <span className="text-4xl font-extrabold text-[#EA580C] tracking-tight">
                  {streakCount}
                </span>
                <span className="text-[16px] font-bold text-[#475569]">ngày liên tiếp</span>
              </div>
              <p className="text-[12px] text-[#64748B] mt-1 px-2">
                {isActiveToday
                  ? "🔥 Bạn đã duy trì chuỗi hôm nay! Giữ vững phong độ vào ngày mai nhé."
                  : streakCount > 0
                  ? "⚡ Bạn chưa ôn tập hôm nay! Hãy học ít nhất 1 từ để chuỗi không bị đứt."
                  : "Bắt đầu học 1 từ ngay hôm nay để thắp sáng ngọn lửa đầu tiên!"}
              </p>
            </div>

            {/* 7-DAY MINI CALENDAR (DUOLINGO STYLE) */}
            <div className="bg-[#F8FAFC] rounded-xl p-3 border border-[#E2E8F0]">
              <div className="text-[11px] font-semibold text-[#64748B] uppercase tracking-wider mb-2.5 flex items-center justify-between">
                <span>Tuần này</span>
                <span className="text-[10px] lowercase text-[#94A3B8]">t2 - cn</span>
              </div>

              <div className="grid grid-cols-7 gap-1.5">
                {weeklyDays.map((item) => {
                  return (
                    <div
                      key={item.dateKey}
                      className="flex flex-col items-center gap-1"
                    >
                      <span className="text-[11px] font-medium text-[#64748B]">
                        {item.dayLabel}
                      </span>
                      <div
                        title={`${item.dateKey}: ${
                          item.isLearned ? "Đã học" : item.isToday ? "Hôm nay" : "Chưa học"
                        }`}
                        className={`w-8 h-8 rounded-full flex items-center justify-center text-[12px] font-bold transition-all ${
                          item.isLearned
                            ? "bg-[#EA580C] text-white shadow-xs"
                            : item.isToday
                            ? "bg-white border-2 border-[#EA580C] text-[#EA580C] animate-pulse"
                            : item.isFuture
                            ? "bg-[#F1F5F9] text-[#94A3B8] border border-[#E2E8F0]"
                            : "bg-[#E2E8F0] text-[#64748B]"
                        }`}
                      >
                        {item.isLearned ? (
                          <Flame className="w-4 h-4 fill-white" />
                        ) : (
                          <span>{item.dayNumber}</span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Call To Action Button */}
            {!isActiveToday && (
              <div className="mt-4">
                <Link
                  href="/review"
                  onClick={() => setIsStreakPopoverOpen(false)}
                  className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-[13px] font-semibold transition-colors shadow-xs"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>Vào học ngay để giữ chuỗi</span>
                  <ChevronRight className="w-4 h-4" />
                </Link>
              </div>
            )}
          </div>
        )}

        {/* 2. HUY HIỆU DAILY GOAL (MỤC TIÊU NGÀY) - BẤM VÀO ĐỂ ĐỔI MỤC TIÊU */}
        <button
          type="button"
          onClick={() => setIsGoalModalOpen(true)}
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
        isOpen={isGoalModalOpen}
        onClose={() => setIsGoalModalOpen(false)}
        currentLimit={dailyLimit}
        onSave={handleSaveLimit}
      />
    </>
  );
}
