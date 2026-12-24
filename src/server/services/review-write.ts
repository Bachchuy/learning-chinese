// Internal service: userId must come from verified server-side authorization.
import { db } from "@/server/db";
import { cardStates, reviewLogs } from "@/server/db/schema";
import { and, eq, sql } from "drizzle-orm";
import { f, toFsrsCard, type Grade } from "@/core/fsrs";

export async function persistReview(userId: string, params: { wordId: number; grade: Grade; deckId?: string; requestId: string }) {
  const { wordId, grade, deckId, requestId } = params;
  return db.transaction(async (tx) => {
      await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${userId}), ${wordId})`);
      const now = new Date();
      const [existing] = await tx.select().from(reviewLogs).where(and(eq(reviewLogs.userId, userId), eq(reviewLogs.requestId, requestId))).limit(1);
      if (existing) {
        if (existing.wordId !== wordId || existing.grade !== grade) throw new Error("Request ID conflict");
        const [card] = await tx.select().from(cardStates).where(and(eq(cardStates.userId, userId), eq(cardStates.wordId, wordId))).limit(1);
        if (!card) throw new Error("Missing reviewed card");
        return card;
      }
    // 1. Lấy trạng thái hiện tại của thẻ
    const [currentState] = await tx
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
    const fsrsCard = toFsrsCard(currentState, now);
    const scheduling = f.repeat(fsrsCard, now);

    // Ở đây grade đã tự động mang kiểu Grade (1 | 2 | 3 | 4) nên không cần dùng "as" nữa!
    const nextItem = scheduling[grade];
    const nextCard = nextItem.card;
    const logItem = nextItem.log;

    // 3. Upsert vào bảng card_states (nếu chưa có thì insert, có rồi thì update)
    const [updated] = await tx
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
        learningSteps: nextCard.learning_steps,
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
          learningSteps: nextCard.learning_steps,
          reps: nextCard.reps,
          lapses: nextCard.lapses,
          lastReview: nextCard.last_review ?? now,
          updatedAt: now,
        },
      }).returning();

    // 4. Ghi nhận 1 dòng lịch sử vào review_logs
    await tx.insert(reviewLogs).values({
      requestId,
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

    return updated;
    });

}
