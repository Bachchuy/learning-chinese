"use server";

import { db } from "@/server/db";
import { words, decks, deckCards, cardStates, reviewLogs } from "@/server/db/schema";
import { eq, and, gte } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { type Grade, type DbCardState } from "@/core/fsrs";
import { buildReviewQueue } from "@/core/review-queue";

import { getAuthenticatedUserId } from "@/server/auth/session";
import { findReadableDeck, isValidUuid } from "@/server/auth/deck-access";
import { startOfStudyDay } from "@/core/study-day";
import { persistReview } from "@/server/services/review-write";

// Bộ nhớ đệm bộ thẻ hệ thống HSK 1 (tiết kiệm 1 truy vấn roundtrip 150ms mỗi lần ôn)
let cachedSystemDeck: { id: string; name: string } | null = null;

// Type Guard chuẩn TypeScript: Tự động thu hẹp kiểu number thành 1 | 2 | 3 | 4
function isValidGrade(val: number): val is Grade {
  return [1, 2, 3, 4].includes(val);
}

export interface GetReviewQueueOptions {
  dailyNewLimit?: number; // Hạn mức từ mới/ngày người dùng cài đặt
  extraNewCards?: number; // Số từ mới nạp thêm khi bấm "Học thêm từ mới"
}

/**
 * 1. Lấy danh sách hàng đợi thẻ cần ôn tập hôm nay (Đã tối ưu gộp LEFT JOIN và Promise.all)
 */
export async function getReviewQueueAction(
  deckId?: string,
  options?: GetReviewQueueOptions
) {
  try {
    const userId = await getAuthenticatedUserId();
    if (!userId) {
      return {
        success: false,
        requiresAuth: true,
        error: "Vui lòng đăng nhập để tải hàng đợi ôn tập",
        queue: [],
      };
    }
    // 1. Xác định bộ thẻ cần học (Nếu không truyền deckId thì lấy bộ HSK 1 hệ thống)
    let targetDeckId = deckId;
    let targetDeckName = "HSK 2.0 Cấp độ 1";

    if (!targetDeckId) {
      if (!cachedSystemDeck) {
        const [systemDeck] = await db
          .select({ id: decks.id, name: decks.name })
          .from(decks)
          .where(eq(decks.isSystem, true))
          .limit(1);

        if (!systemDeck) {
          return { success: false, error: "Không tìm thấy bộ thẻ hệ thống", queue: [] };
        }
        cachedSystemDeck = systemDeck;
      }
      targetDeckId = cachedSystemDeck.id;
      targetDeckName = cachedSystemDeck.name;
    } else {
      if (!isValidUuid(targetDeckId)) {
        return { success: false, error: "Không có quyền truy cập bộ thẻ", queue: [] };
      }
      const customDeck = await findReadableDeck(targetDeckId, userId);
      if (!customDeck) return { success: false, error: "Không có quyền truy cập bộ thẻ", queue: [] };
      if (customDeck) {
        targetDeckName = customDeck.name;
      }
    }

    // 2. Chạy song song: (1) Lấy từ vựng + trạng thái FSRS qua LEFT JOIN, và (2) Lấy số từ mới đã học hôm nay
    const startOfToday = startOfStudyDay();

    const [deckRows, todayNewLogs] = await Promise.all([
      db
        .select({
          word: {
            id: words.id,
            hanzi: words.hanzi,
            traditional: words.traditional,
            pinyin: words.pinyin,
            pinyinClean: words.pinyinClean,
            hanviet: words.hanviet,
            meaningVi: words.meaningVi,
            meaningEn: words.meaningEn,
            partsOfSpeech: words.partsOfSpeech,
            hskLevel: words.hskLevel,
            exampleHanzi: words.exampleHanzi,
            examplePinyin: words.examplePinyin,
            exampleVi: words.exampleVi,
          },
          cardState: cardStates,
        })
        .from(deckCards)
        .innerJoin(words, eq(deckCards.wordId, words.id))
        .leftJoin(
          cardStates,
          and(
            eq(cardStates.wordId, words.id),
            eq(cardStates.userId, userId)
          )
        )
        .where(eq(deckCards.deckId, targetDeckId)),

      db
        .select({ id: reviewLogs.id })
        .from(reviewLogs)
        .where(
          and(
            eq(reviewLogs.userId, userId),
            eq(reviewLogs.state, 0), // state = 0 là lúc thẻ còn mới tinh
            gte(reviewLogs.reviewedAt, startOfToday)
          )
        ),
    ]);

    if (deckRows.length === 0) {
      return {
        success: true,
        deckName: targetDeckName,
        queue: [],
        totalDue: 0,
        totalNew: 0,
        totalWordsInDeck: 0,
      };
    }

    // 3. Tính toán hạn mức từ mới
    const todayNewCount = todayNewLogs.length;
    const requested = options?.dailyNewLimit ?? 10;
    const baseLimit = Number.isInteger(requested) && requested >= 1 && requested <= 100 ? requested : 10;

    const effectiveLimit =
      options?.extraNewCards && options.extraNewCards > 0
        ? Math.max(baseLimit, todayNewCount + Math.min(100, Math.floor(options.extraNewCards)))
        : baseLimit;

    // 4. Kết hợp từ vựng và trạng thái thành các QueueItem trực tiếp từ kết quả JOIN
    const queueItems = deckRows.map((row) => ({
      word: row.word,
      cardState: (row.cardState as DbCardState) || null,
    }));

    // 5. Chạy thuật toán xếp hàng (ưu tiên từ cũ đến hạn trước, từ mới sau)
    const result = buildReviewQueue(queueItems, {
      now: new Date(),
      dailyNewLimit: effectiveLimit,
      todayNewCount,
    });

    return {
      success: true,
      deckName: targetDeckName,
      queue: result.queue,
      totalDue: result.totalDue,
      totalNew: result.totalNew,
      todayNewCount,
      dailyNewLimit: baseLimit,
      remainingNewSlots: Math.max(0, effectiveLimit - todayNewCount),
      hasMoreNewWords: result.remainingPoolNew > 0,
      totalWordsInDeck: deckRows.length,
    };
  } catch (error) {
    console.error("Lỗi khi tải hàng đợi ôn tập:", error);
    return { success: false, error: "Vui lòng đăng nhập hoặc thử tải lại hàng đợi ôn tập", queue: [] };
  }
}

/**
 * 2. Chấm điểm FSRS cho thẻ và lưu kết quả vào Database
 */
export async function submitReviewGradeAction(params: {
  wordId: number;
  grade: number; // 1: Again, 2: Hard, 3: Good, 4: Easy
  deckId?: string;
  requestId: string;
}) {
  const { wordId, grade, deckId } = params;
  const { requestId } = params;

  try {
    // Kiểm tra điểm số hợp lệ bằng Type Guard (loại bỏ giá trị ngoài 1..4)
    if (!isValidGrade(grade)) {
      return { success: false, error: "Điểm đánh giá không hợp lệ" };
    }

    const userId = await getAuthenticatedUserId();
    if (!userId) {
      return {
        success: false,
        requiresAuth: true,
        error: "Vui lòng đăng nhập để lưu điểm ôn tập",
      };
    }
    if (!Number.isInteger(wordId) || wordId <= 0 || !isValidUuid(requestId)) return { success: false, error: "Yêu cầu không hợp lệ" };
    if (deckId) {
      if (!isValidUuid(deckId)) return { success: false, error: "Không có quyền truy cập bộ thẻ" };
      const deck = await findReadableDeck(deckId, userId);
      if (!deck) return { success: false, error: "Không có quyền truy cập bộ thẻ" };
      const [membership] = await db.select({ id: deckCards.id }).from(deckCards).where(and(eq(deckCards.deckId, deckId), eq(deckCards.wordId, wordId))).limit(1);
      if (!membership) return { success: false, error: "Từ không thuộc bộ thẻ" };
    } else {
      const [membership] = await db.select({ id: deckCards.id }).from(deckCards).innerJoin(decks, eq(decks.id, deckCards.deckId)).where(and(eq(decks.isSystem, true), eq(deckCards.wordId, wordId))).limit(1);
      if (!membership) return { success: false, error: "Từ không thuộc bộ thẻ hệ thống" };
    }
    const saved = await persistReview(userId, { wordId, grade, deckId, requestId });

    // Làm mới cache cho các trang liên quan
    revalidatePath("/review");
    revalidatePath("/");
    revalidatePath("/decks");
    if (deckId) {
      revalidatePath(`/decks/${deckId}`);
    }

    return {
      success: true,
      nextDue: saved.due,
      state: saved.state,
      cardState: saved,
    };
  } catch (error) {
    console.error("Lỗi khi lưu điểm ôn tập:", error);
    return { success: false, error: "Không thể lưu điểm ôn tập lúc này" };
  }
}
