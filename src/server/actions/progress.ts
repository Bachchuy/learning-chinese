"use server";

import { db } from "@/server/db";
import { words, deckCards, cardStates } from "@/server/db/schema";
import { eq, and, inArray } from "drizzle-orm";

const GUEST_USER_ID = "guest_default_user";

export interface FsrsProgress {
  totalWords: number;      // Tổng số từ trong bộ thẻ / hệ thống
  learnedCount: number;    // Đã học ít nhất 1 lần (reps > 0)
  masteredCount: number;   // Đã thuộc dài hạn (stability >= 21 ngày)
  dueCount: number;        // Cần ôn tập ngay hôm nay (due <= now)
  learningCount: number;   // Đang trong chu kỳ nạp từ mới
  percentLearned: number;  // Tỷ lệ % đã học
  percentMastered: number; // Tỷ lệ % đã thuộc
}

// Hàm lấy tiến độ học tập FSRS của người dùng cho một bộ thẻ cụ thể hoặc toàn bộ từ vựng HSK 1 nếu không truyền deckId
export async function getFsrsProgress(
  deckId?: string,  // Nếu không truyền deckId thì lấy tiến độ toàn bộ từ vựng HSK 1
  userId: string = GUEST_USER_ID  // Mặc định là user khách
): Promise<FsrsProgress> {
  try {
    let targetWordIds: number[] = [];  // Danh sách ID từ vựng cần tính tiến độ
    let totalWords = 0;  // Tổng số từ vựng cần tính tiến độ

    // 1. Xác định danh sách từ cần tính tiến độ
    if (deckId) {
      // Nếu truyền deckId cụ thể: lấy danh sách từ thuộc deck đó
      const cardsInDeck = await db
        .select({ wordId: deckCards.wordId })
        .from(deckCards)
        .where(eq(deckCards.deckId, deckId));

      targetWordIds = cardsInDeck.map((c) => c.wordId);  // Lấy danh sách ID từ vựng từ các thẻ trong bộ thẻ
      totalWords = targetWordIds.length;
    } else {
      // Nếu không truyền deckId: lấy mặc định toàn bộ từ vựng HSK 1
      const allWords = await db.select({ id: words.id }).from(words);
      targetWordIds = allWords.map((w) => w.id);
      totalWords = targetWordIds.length;
    }

    if (totalWords === 0) {  // Nếu không có từ vựng nào để tính tiến độ, trả về tiến độ mặc định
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

    // 2. Lấy trạng thái FSRS của người dùng cho các từ vựng này
    const states = await db
      .select()
      .from(cardStates)
      .where(
        and(
          eq(cardStates.userId, userId),
          inArray(cardStates.wordId, targetWordIds)
        )
      );

    const now = new Date();

    // 3. Phân loại theo tiêu chuẩn FSRS
    const learnedCount = states.filter((s) => s.reps > 0).length;  // Đã học ít nhất 1 lần (reps > 0)
    const masteredCount = states.filter((s) => s.stability >= 21).length;  // Đã thuộc dài hạn (stability >= 21 ngày)
    const dueCount = states.filter((s) => new Date(s.due) <= now && s.state !== 0).length;  // Cần ôn tập ngay hôm nay (due <= now) và không phải là trạng thái chưa học (state !== 0)
    const learningCount = states.filter((s) => s.state === 1 || s.state === 3).length;  // Đang trong chu kỳ nạp từ mới (state = 1 hoặc state = 3)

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
    console.error("Lỗi lấy tiến độ FSRS:", error);  // Ghi log lỗi ra console để dễ dàng debug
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