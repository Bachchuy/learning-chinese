"use server";

import { db } from "@/server/db";
import { words, deckCards, cardStates, reviewLogs } from "@/server/db/schema";
import { eq, and, inArray, sql, gte, desc } from "drizzle-orm";
import { calculateStreak, type StreakResult } from "@/core/streak";

import { getAuthenticatedUserId } from "@/server/auth/session";
import { findReadableDeck, isValidUuid } from "@/server/auth/deck-access";
import { startOfStudyDay } from "@/core/study-day";

// Bộ nhớ đệm tổng số lượng từ vựng hệ thống
let cachedTotalWordsCount: number | null = null;

export interface FsrsProgress {
  totalWords: number;      // Tổng số từ trong bộ thẻ / hệ thống
  learnedCount: number;    // Đã học ít nhất 1 lần (reps > 0)
  masteredCount: number;   // Đã thuộc dài hạn (stability >= 21 ngày)
  dueCount: number;        // Cần ôn tập ngay hôm nay (due <= now)
  learningCount: number;   // Đang trong chu kỳ nạp từ mới
  percentLearned: number;  // Tỷ lệ % đã học
  percentMastered: number; // Tỷ lệ % đã thuộc
}

// Hàm lấy tiến độ học tập FSRS của người dùng (Đã tối ưu truy vấn)
export async function getFsrsProgress(
  deckId?: string
): Promise<FsrsProgress> {
  try {
    if (deckId && !isValidUuid(deckId)) {
      return {
        totalWords: 0,
        learnedCount: 0,
        masteredCount: 0,
        dueCount: 0,
        learningCount: 0,
        percentLearned: 0,
        percentMastered: 0,
      };
    }
    const userId = await getAuthenticatedUserId();
    if (deckId && !(await findReadableDeck(deckId, userId))) {
      return {
        totalWords: 0,
        learnedCount: 0,
        masteredCount: 0,
        dueCount: 0,
        learningCount: 0,
        percentLearned: 0,
        percentMastered: 0,
      };
    }
    let targetWordIds: number[] = [];
    let totalWords = 0;

    // 1. Xác định danh sách từ cần tính tiến độ
    if (deckId) {
      // Nếu truyền deckId cụ thể: lấy danh sách từ thuộc deck đó
      const cardsInDeck = await db
        .select({ wordId: deckCards.wordId })
        .from(deckCards)
        .where(eq(deckCards.deckId, deckId));

      targetWordIds = cardsInDeck.map((c) => c.wordId);
      totalWords = targetWordIds.length;
    } else {
      // Nếu không truyền deckId: lấy tổng số từ đã cache
      if (!cachedTotalWordsCount) {
        const countRes = await db
          .select({ count: sql<number>`count(*)::int` })
          .from(words);
        cachedTotalWordsCount = countRes[0]?.count || 150;
      }
      totalWords = cachedTotalWordsCount;
    }

    if (totalWords === 0) {
      return {
        totalWords: 0,
        learnedCount: 0,
        masteredCount: 0,
        dueCount: 0,
        learningCount: 0,
        percentLearned: 0,
        percentMastered: 0,
      };
    }

    // 2. Lấy trạng thái FSRS của người dùng
    const states = userId ? await db
      .select()
      .from(cardStates)
      .where(
        deckId && targetWordIds.length > 0
          ? and(
              eq(cardStates.userId, userId),
              inArray(cardStates.wordId, targetWordIds)
            )
          : eq(cardStates.userId, userId)
      ) : [];

    const now = new Date();

    // 3. Phân loại theo tiêu chuẩn FSRS
    const learnedCount = states.filter((s) => s.reps > 0).length;
    const masteredCount = states.filter((s) => s.stability >= 21).length;
    const dueCount = states.filter((s) => new Date(s.due) <= now && s.state !== 0).length;
    const learningCount = states.filter((s) => s.state === 1 || s.state === 3).length;

    const percentLearned = Math.min(
      100,
      Math.round((learnedCount / totalWords) * 100)
    );
    const percentMastered = Math.min(
      100,
      Math.round((masteredCount / totalWords) * 100)
    );
    
    // 4. Trả về kết quả tiến độ FSRS
    return {
      totalWords,
      learnedCount,
      masteredCount,
      dueCount,
      learningCount,
      percentLearned,
      percentMastered,
    };
  } catch (error) {
    console.error("Lỗi lấy tiến độ FSRS:", error);
    return {
      totalWords: 0,
      learnedCount: 0,
      masteredCount: 0,
      dueCount: 0,
      learningCount: 0,
      percentLearned: 0,
      percentMastered: 0,
    };
  }
}

export interface GamificationStats {
  streak: StreakResult;
  todayNewCount: number; // Số từ mới nạp vào hôm nay
  todayTotalReviews: number; // Tổng số lượt ôn tập/lật thẻ hôm nay
}

/**
 * Lấy số liệu Gamification (Streak & Tiến độ học tập hôm nay)
 */
export async function getGamificationStats(): Promise<GamificationStats> {
  try {
    const userId = await getAuthenticatedUserId();
    if (!userId) return { streak: calculateStreak([]), todayNewCount: 0, todayTotalReviews: 0 };
    const startOfToday = startOfStudyDay();

    // Truy vấn song song: Lấy toàn bộ mốc reviewedAt để tính streak, và đếm hoạt động hôm nay
    const [allLogs, todayLogs] = await Promise.all([
      db
        .select({ reviewedAt: reviewLogs.reviewedAt })
        .from(reviewLogs)
        .where(eq(reviewLogs.userId, userId))
        .orderBy(desc(reviewLogs.reviewedAt)),

      db
        .select({
          id: reviewLogs.id,
          state: reviewLogs.state,
        })
        .from(reviewLogs)
        .where(
          and(
            eq(reviewLogs.userId, userId),
            gte(reviewLogs.reviewedAt, startOfToday)
          )
        ),
    ]);

    const streak = calculateStreak(
      allLogs.map((log) => log.reviewedAt),
      new Date()
    );

    // Từ mới nạp hôm nay là những từ có state = 0 trước khi chấm điểm
    const todayNewCount = todayLogs.filter((log) => log.state === 0).length;
    const todayTotalReviews = todayLogs.length;

    return {
      streak,
      todayNewCount,
      todayTotalReviews,
    };
  } catch (error) {
    console.error("Lỗi lấy thống kê gamification:", error);
    return {
      streak: {
        currentStreak: 0,
        isActiveToday: false,
        lastLearnedDate: null,
        learnedDates: [],
      },
      todayNewCount: 0,
      todayTotalReviews: 0,
    };
  }
}

