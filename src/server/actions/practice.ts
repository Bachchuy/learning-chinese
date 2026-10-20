"use server";

import { db } from "@/server/db";
import { words } from "@/server/db/schema";
import { isNotNull, and, eq, sql } from "drizzle-orm";

export interface SentenceToken {
  id: string; // ID duy nhất cho mỗi token (tránh xung đột key khi câu có từ lặp)
  text: string;
}

export interface SentenceExercise {
  id: number;
  targetHanzi: string; // Câu đầy đủ gốc (kèm dấu câu, ví dụ: "现在是下午三点。")
  targetClean: string; // Chuỗi chữ Hán sạch không dấu câu để so sánh kết quả
  pinyin: string; // Pinyin câu đầy đủ
  meaningVi: string; // Dịch nghĩa tiếng Việt câu
  coreWordHanzi: string; // Từ vựng gốc được học (ví dụ: "点")
  coreWordPinyin: string;
  tokens: SentenceToken[]; // Danh sách các token đã xáo trộn
  correctTokens: string[]; // Mảng các token theo thứ tự đúng ban đầu
}

/**
 * Lấy danh sách bài tập sắp xếp câu ngẫu nhiên từ kho từ vựng HSK
 */
export async function getSentenceExercisesAction(
  limit = 10,
  hskLevel = 1
): Promise<{
  success: boolean;
  exercises?: SentenceExercise[];
  totalAvailable?: number;
  error?: string;
}> {
  try {
    const list = await db
      .select({
        id: words.id,
        hanzi: words.hanzi,
        pinyin: words.pinyin,
        exampleHanzi: words.exampleHanzi,
        examplePinyin: words.examplePinyin,
        exampleVi: words.exampleVi,
      })
      .from(words)
      .where(
        and(
          eq(words.hskLevel, hskLevel),
          isNotNull(words.exampleHanzi),
          isNotNull(words.exampleVi)
        )
      )
      .orderBy(sql`RANDOM()`)
      .limit(limit * 2); // Lấy dôi ra để lọc những câu có >= 2 tokens

    const segmenter = new Intl.Segmenter("zh-CN", { granularity: "word" });
    const exercises: SentenceExercise[] = [];

    for (const item of list) {
      if (!item.exampleHanzi || !item.exampleVi) continue;

      const raw = item.exampleHanzi.trim();
      const clean = raw.replace(/[。！？!?,，、；;\s]/g, "");
      const segments = Array.from(segmenter.segment(clean))
        .map((s) => s.segment.trim())
        .filter((s) => s.length > 0);

      // Chỉ lấy câu có từ 2 token trở lên
      if (segments.length < 2) continue;

      // Tạo danh sách tokens có ID duy nhất
      const originalTokens: SentenceToken[] = segments.map((text, idx) => ({
        id: `${item.id}-tok-${idx}`,
        text,
      }));

      // Xáo trộn tokens (Fisher-Yates shuffle)
      const shuffled = [...originalTokens];
      let shuffleTries = 0;
      do {
        for (let i = shuffled.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
        }
        shuffleTries++;
      } while (
        shuffleTries < 5 &&
        shuffled.map((t) => t.text).join("") === clean &&
        shuffled.length > 2
      );

      exercises.push({
        id: item.id,
        targetHanzi: raw,
        targetClean: clean,
        pinyin: item.examplePinyin || "",
        meaningVi: item.exampleVi,
        coreWordHanzi: item.hanzi,
        coreWordPinyin: item.pinyin,
        tokens: shuffled,
        correctTokens: segments,
      });

      if (exercises.length >= limit) break;
    }

    return {
      success: true,
      exercises,
      totalAvailable: exercises.length,
    };
  } catch (err) {
    console.error("Lỗi khi lấy bài tập sắp xếp câu:", err);
    return {
      success: false,
      error: "Không thể tải danh sách bài tập lúc này",
    };
  }
}
