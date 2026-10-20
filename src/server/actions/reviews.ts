"use server";

import { db } from "@/server/db";
import { words, decks, deckCards, cardStates, reviewLogs } from "@/server/db/schema";
import { eq, and, gte } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { f, toFsrsCard, type Grade, type DbCardState } from "@/core/fsrs";
import { buildReviewQueue } from "@/core/review-queue";

const GUEST_USER_ID = "guest_default_user";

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
  userId: string = GUEST_USER_ID,
  options?: GetReviewQueueOptions
) {
  try {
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
      const [customDeck] = await db
        .select({ name: decks.name })
        .from(decks)
        .where(eq(decks.id, targetDeckId))
        .limit(1);
      if (customDeck) {
        targetDeckName = customDeck.name;
      }
    }

    // 2. Chạy song song: (1) Lấy từ vựng + trạng thái FSRS qua LEFT JOIN, và (2) Lấy số từ mới đã học hôm nay
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);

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
    let baseLimit = options?.dailyNewLimit ?? 10;
    if (baseLimit < 1) baseLimit = 10;

    const effectiveLimit =
      options?.extraNewCards && options.extraNewCards > 0
        ? Math.max(baseLimit, todayNewCount + options.extraNewCards)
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
    return { success: false, error: "Không thể tải hàng đợi ôn tập", queue: [] };
  }
}

/**
 * 2. Chấm điểm FSRS cho thẻ và lưu kết quả vào Database
 */
export async function submitReviewGradeAction(params: {
  wordId: number;
  grade: number; // 1: Again, 2: Hard, 3: Good, 4: Easy
  deckId?: string;
  userId?: string;
}) {
  const { wordId, grade, deckId } = params;
  const userId = params.userId || GUEST_USER_ID;
  const now = new Date();

  try {
    // Kiểm tra điểm số hợp lệ bằng Type Guard (loại bỏ giá trị ngoài 1..4)
    if (!isValidGrade(grade)) {
      return { success: false, error: "Điểm đánh giá không hợp lệ" };
    }

    // 1. Lấy trạng thái hiện tại của thẻ
    const [currentState] = await db
      .select()
      .from(cardStates)
      .where(
        and(
          eq(cardStates.userId, userId),
          eq(cardStates.wordId, wordId)
        )
      )
      .limit(1);

    // 2. Chuyển đổi sang format Card của FSRS và tính toán
    const fsrsCard = toFsrsCard(currentState as DbCardState | undefined);
    const scheduling = f.repeat(fsrsCard, now);
    
    // Ở đây grade đã tự động mang kiểu Grade (1 | 2 | 3 | 4) nên không cần dùng "as" nữa!
    const nextItem = scheduling[grade];
    const nextCard = nextItem.card;
    const logItem = nextItem.log;

    // 3. Upsert vào bảng card_states (nếu chưa có thì insert, có rồi thì update)
    await db
      .insert(cardStates)
      .values({
        userId,
        wordId,
        state: nextCard.state,
        due: nextCard.due,
        stability: nextCard.stability,
        difficulty: nextCard.difficulty,
        elapsedDays: nextCard.elapsed_days,
        scheduledDays: nextCard.scheduled_days,
        reps: nextCard.reps,
        lapses: nextCard.lapses,
        lastReview: nextCard.last_review ?? now,
        updatedAt: now,
      })
      .onConflictDoUpdate({
        target: [cardStates.userId, cardStates.wordId],
        set: {
          state: nextCard.state,
          due: nextCard.due,
          stability: nextCard.stability,
          difficulty: nextCard.difficulty,
          elapsedDays: nextCard.elapsed_days,
          scheduledDays: nextCard.scheduled_days,
          reps: nextCard.reps,
          lapses: nextCard.lapses,
          lastReview: nextCard.last_review ?? now,
          updatedAt: now,
        },
      });

    // 4. Ghi nhận 1 dòng lịch sử vào review_logs
    await db.insert(reviewLogs).values({
      userId,
      wordId,
      deckId: deckId || null,
      grade,
      state: logItem.state,
      due: logItem.due,
      stability: logItem.stability,
      difficulty: logItem.difficulty,
      elapsedDays: logItem.elapsed_days,
      lastElapsedDays: logItem.last_elapsed_days ?? 0,
      scheduledDays: logItem.scheduled_days,
      reviewedAt: now,
    });

    // Làm mới cache cho các trang liên quan
    revalidatePath("/review");
    revalidatePath("/");
    revalidatePath("/decks");
    if (deckId) {
      revalidatePath(`/decks/${deckId}`);
    }

    return {
      success: true,
      nextDue: nextCard.due,
      state: nextCard.state,
    };
  } catch (error) {
    console.error("Lỗi khi lưu điểm ôn tập:", error);
    return { success: false, error: "Không thể lưu điểm ôn tập lúc này" };
  }
}
