"use server";

import { and, eq, inArray, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { loadHanyuReleaseLesson } from "@/core/curriculum/hanyu-release";
import type { LocalLessonRecord } from "@/core/curriculum/progress-local";
import {
  extractLessonVocab,
  isValidLessonRecord,
  VALID_HANYU_KEY,
  VALID_LESSON_KEY,
} from "@/core/curriculum/vocab-export";
import { getAuthenticatedUserId } from "@/server/auth/session";
import { db } from "@/server/db";
import { deckCards, decks, lessonProgress, words } from "@/server/db/schema";

function dbRecord(row: {
  fields: Record<string, unknown>;
  updatedAt: Date;
  completedAt: Date | null;
}): LocalLessonRecord {
  return {
    version: 1,
    fields: row.fields,
    updatedAt: row.updatedAt.getTime(),
    ...(row.completedAt ? { completedAt: row.completedAt.getTime() } : {}),
  };
}

export async function getCurriculumProgress() {
  const userId = await getAuthenticatedUserId();
  if (!userId) {
    return { authenticated: false as const, records: {} as Record<string, LocalLessonRecord> };
  }
  const rows = await db
    .select({
      lessonKey: lessonProgress.lessonKey,
      fields: lessonProgress.fields,
      updatedAt: lessonProgress.updatedAt,
      completedAt: lessonProgress.completedAt,
    })
    .from(lessonProgress)
    .where(eq(lessonProgress.userId, userId));
  const records: Record<string, LocalLessonRecord> = {};
  for (const row of rows) {
    records[row.lessonKey] = dbRecord(row);
  }
  return { authenticated: true as const, records };
}

export async function syncLessonProgress(lessonKey: string, record: LocalLessonRecord) {
  const userId = await getAuthenticatedUserId();
  if (!userId) {
    return { synced: false as const };
  }
  if (!VALID_LESSON_KEY.test(lessonKey) || !isValidLessonRecord(record)) {
    return { synced: false as const, error: "Tiến độ bài học không hợp lệ." };
  }
  const completedAt = record.completedAt === undefined ? null : new Date(record.completedAt);
  const updatedAt = new Date(record.updatedAt);
  await db
    .insert(lessonProgress)
    .values({ userId, lessonKey, fields: record.fields, completedAt, updatedAt })
    .onConflictDoUpdate({
      target: [lessonProgress.userId, lessonProgress.lessonKey],
      set: {
        fields: sql`CASE WHEN ${lessonProgress.updatedAt} <= excluded.updated_at THEN ${lessonProgress.fields} || excluded.fields ELSE excluded.fields || ${lessonProgress.fields} END`,
        completedAt: sql`COALESCE(${lessonProgress.completedAt}, excluded.completed_at)`,
        updatedAt: sql`GREATEST(${lessonProgress.updatedAt}, excluded.updated_at)`,
      },
    });
  return { synced: true as const };
}

export async function saveLessonVocabToDeck(lessonKey: string) {
  const userId = await getAuthenticatedUserId();
  if (!userId) {
    return {
      success: false as const,
      requiresAuth: true as const,
      error: "Vui lòng đăng nhập để lưu từ mới vào FSRS.",
    };
  }
  const match = VALID_HANYU_KEY.exec(lessonKey);
  if (!match) {
    return {
      success: false as const,
      requiresAuth: false as const,
      error: "Bài học không hợp lệ.",
    };
  }
  const volume = Number(match[1]);
  const lessonNo = Number(match[2]);
  const loaded = await loadHanyuReleaseLesson(volume, lessonNo, "");
  if (!loaded) {
    return {
      success: false as const,
      requiresAuth: false as const,
      error: "Không tìm thấy dữ liệu bài học.",
    };
  }
  const vocab = extractLessonVocab(loaded.lesson);
  if (vocab.length === 0) {
    return {
      success: false as const,
      requiresAuth: false as const,
      error: "Bài học chưa có danh sách từ mới để lưu.",
    };
  }
  const deckName = `Hán Ngữ Q${volume} · Bài ${lessonNo}`;
  const result = await db.transaction(async (tx) => {
    await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${userId}), hashtext(${deckName}))`);
    let [deck] = await tx
      .select()
      .from(decks)
      .where(and(eq(decks.userId, userId), eq(decks.name, deckName), eq(decks.isSystem, false)))
      .limit(1);
    if (!deck) {
      [deck] = await tx
        .insert(decks)
        .values({
          userId,
          name: deckName,
          description: `Từ mới trong ${loaded.lesson.titleVi || loaded.lesson.titleHanzi}`,
          isSystem: false,
        })
        .returning();
    }
    const existing = vocab.length
      ? await tx
          .select({ id: words.id, hanzi: words.hanzi })
          .from(words)
          .where(inArray(words.hanzi, vocab.map((x) => x.hanzi)))
      : [];
    const wordIds = new Map(existing.map((row) => [row.hanzi, row.id]));
    for (const item of vocab) {
      if (wordIds.has(item.hanzi)) {
        continue;
      }
      await tx.execute(sql`select pg_advisory_xact_lock(hashtext('hanyu-word'), hashtext(${item.hanzi}))`);
      const [raced] = await tx
        .select({ id: words.id })
        .from(words)
        .where(eq(words.hanzi, item.hanzi))
        .limit(1);
      if (raced) {
        wordIds.set(item.hanzi, raced.id);
        continue;
      }
      const [created] = await tx
        .insert(words)
        .values({
          hanzi: item.hanzi,
          pinyin: item.pinyin,
          pinyinClean: item.pinyinClean,
          hanviet: item.hanviet,
          meaningVi: item.meaningVi,
          hskLevel: volume,
        })
        .returning({ id: words.id });
      wordIds.set(item.hanzi, created.id);
    }
    const inserted = await tx
      .insert(deckCards)
      .values(vocab.map((item) => ({ deckId: deck.id, wordId: wordIds.get(item.hanzi)! })))
      .onConflictDoNothing()
      .returning({ wordId: deckCards.wordId });
    return {
      deckId: deck.id,
      deckName: deck.name,
      addedCount: inserted.length,
      totalVocab: vocab.length,
    };
  });
  revalidatePath("/decks");
  revalidatePath(`/decks/${result.deckId}`);
  return { success: true as const, requiresAuth: false as const, ...result };
}
