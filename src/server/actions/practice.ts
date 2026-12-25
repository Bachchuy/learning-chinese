"use server";

import { db } from "@/server/db";
import { words } from "@/server/db/schema";
import { isNotNull, and } from "drizzle-orm";
import { analyzeSentenceGrammar, type GrammarAnalysisResult } from "@/core/grammar";

interface CachedPracticeWord {
  id: number;
  hanzi: string;
  pinyin: string;
  hanviet: string;
  meaningVi: string;
  exampleHanzi: string;
  examplePinyin: string;
  exampleVi: string;
  hskLevel: number;
}

// In-Memory Cache cho từ vựng luyện tập: sinh bài tập tức thì (< 1ms) trong RAM
let cachedPracticeWords: CachedPracticeWord[] | null = null;
let lastPracticeCacheTime = 0;
const PRACTICE_CACHE_TTL_MS = 1000 * 60 * 30; // 30 phút

async function getCachedPracticeWords(hskLevel: number = 1): Promise<CachedPracticeWord[]> {
  const now = Date.now();
  if (cachedPracticeWords && now - lastPracticeCacheTime < PRACTICE_CACHE_TTL_MS) {
    return cachedPracticeWords.filter((w) => w.hskLevel === hskLevel);
  }

  const list = await db
    .select({
      id: words.id,
      hanzi: words.hanzi,
      pinyin: words.pinyin,
      hanviet: words.hanviet,
      meaningVi: words.meaningVi,
      exampleHanzi: words.exampleHanzi,
      examplePinyin: words.examplePinyin,
      exampleVi: words.exampleVi,
      hskLevel: words.hskLevel,
    })
    .from(words)
    .where(
      and(
        isNotNull(words.exampleHanzi),
        isNotNull(words.exampleVi)
      )
    );

  cachedPracticeWords = list.filter(
    (w): w is CachedPracticeWord => Boolean(w.exampleHanzi && w.exampleVi)
  );
  lastPracticeCacheTime = now;
  return cachedPracticeWords.filter((w) => w.hskLevel === hskLevel);
}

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
  grammar?: GrammarAnalysisResult; // Phân tích ngữ pháp chi tiết theo Catalog
}

/**
 * Lấy danh sách bài tập sắp xếp câu ngẫu nhiên từ kho từ vựng HSK (xử lý siêu tốc trong RAM)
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
    const pool = await getCachedPracticeWords(hskLevel);

    // Xáo trộn danh sách ứng viên (Fisher-Yates) trong RAM thay vì gọi sql`RANDOM()`
    const shuffledPool = [...pool];
    for (let i = shuffledPool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffledPool[i], shuffledPool[j]] = [shuffledPool[j], shuffledPool[i]];
    }

    const segmenter = new Intl.Segmenter("zh-CN", { granularity: "word" });
    const exercises: SentenceExercise[] = [];

    for (const item of shuffledPool) {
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

      const grammar = analyzeSentenceGrammar(raw, segments);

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
        grammar,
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

export interface FillBlankOption {
  id: number;
  hanzi: string;
  pinyin: string;
  hanviet?: string;
  meaningVi: string;
}

export interface FillBlankExercise {
  id: number;
  fullSentence: string;
  prefixSentence: string;
  suffixSentence: string;
  correctOptionId: number;
  correctWord: FillBlankOption;
  options: FillBlankOption[];
  pinyin: string;
  meaningVi: string;
}

/**
 * Lấy danh sách bài tập Điền từ vào chỗ trống từ kho HSK (xử lý siêu tốc trong RAM)
 */
export async function getFillBlankExercisesAction(
  limit = 10,
  hskLevel = 1
): Promise<{
  success: boolean;
  exercises?: FillBlankExercise[];
  error?: string;
}> {
  try {
    const allWords = await getCachedPracticeWords(hskLevel);

    // Lọc các từ mà trong câu ví dụ có chứa chính từ đó
    const candidates = allWords.filter(
      (w) => w.exampleHanzi && w.exampleHanzi.includes(w.hanzi)
    );

    if (candidates.length === 0) {
      return { success: true, exercises: [] };
    }

    // Xáo trộn danh sách ứng viên (Fisher-Yates) trong RAM
    const shuffledCandidates = [...candidates];
    for (let i = shuffledCandidates.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffledCandidates[i], shuffledCandidates[j]] = [
        shuffledCandidates[j],
        shuffledCandidates[i],
      ];
    }

    const selectedList = shuffledCandidates.slice(0, limit);
    const exercises: FillBlankExercise[] = [];

    for (const item of selectedList) {
      const full = item.exampleHanzi;
      const idx = full.indexOf(item.hanzi);
      const prefixSentence = full.slice(0, idx);
      const suffixSentence = full.slice(idx + item.hanzi.length);

      const correctOption: FillBlankOption = {
        id: item.id,
        hanzi: item.hanzi,
        pinyin: item.pinyin,
        hanviet: item.hanviet,
        meaningVi: item.meaningVi,
      };

      // Chọn 3 từ gây nhiễu ngẫu nhiên từ kho từ còn lại
      const otherWords = allWords.filter(
        (w) => w.id !== item.id && w.hanzi !== item.hanzi
      );
      for (let i = otherWords.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [otherWords[i], otherWords[j]] = [otherWords[j], otherWords[i]];
      }
      const distractors = otherWords.slice(0, 3).map((w) => ({
        id: w.id,
        hanzi: w.hanzi,
        pinyin: w.pinyin,
        hanviet: w.hanviet,
        meaningVi: w.meaningVi,
      }));

      // Gộp 1 đúng + 3 nhiễu và xáo trộn vị trí các đáp án A, B, C, D
      const options: FillBlankOption[] = [correctOption, ...distractors];
      for (let i = options.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [options[i], options[j]] = [options[j], options[i]];
      }

      exercises.push({
        id: item.id,
        fullSentence: full,
        prefixSentence,
        suffixSentence,
        correctOptionId: item.id,
        correctWord: correctOption,
        options,
        pinyin: item.examplePinyin || "",
        meaningVi: item.exampleVi || "",
      });
    }

    return {
      success: true,
      exercises,
    };
  } catch (err) {
    console.error("Lỗi khi lấy bài tập điền từ:", err);
    return {
      success: false,
      error: "Không thể nạp bài tập điền từ lúc này",
    };
  }
}

export interface ListeningOption {
  id: number;
  hanzi: string;
  pinyin: string;
  hanviet: string;
  meaningVi: string;
}

export interface ListeningExercise {
  id: number;
  targetWord: ListeningOption;
  options: ListeningOption[]; // 4 phương án A, B, C, D
  exampleSentence?: {
    hanzi: string;
    pinyin: string;
    meaningVi: string;
  };
}

/**
 * Lấy danh sách bài tập Luyện nghe & Nhận diện âm (Listening) từ kho HSK (xử lý siêu tốc trong RAM)
 */
export async function getListeningExercisesAction(
  limit = 10,
  hskLevel = 1
): Promise<{
  success: boolean;
  exercises?: ListeningExercise[];
  error?: string;
}> {
  try {
    const allWords = await getCachedPracticeWords(hskLevel);

    if (allWords.length === 0) {
      return { success: true, exercises: [] };
    }

    // Xáo trộn danh sách ứng viên (Fisher-Yates) trong RAM
    const shuffled = [...allWords];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }

    const selected = shuffled.slice(0, limit);
    const exercises: ListeningExercise[] = [];

    for (const item of selected) {
      const correctOption: ListeningOption = {
        id: item.id,
        hanzi: item.hanzi,
        pinyin: item.pinyin,
        hanviet: item.hanviet,
        meaningVi: item.meaningVi,
      };

      // Chọn 3 từ gây nhiễu ngẫu nhiên từ kho từ còn lại
      const otherWords = allWords.filter((w) => w.id !== item.id);
      for (let i = otherWords.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [otherWords[i], otherWords[j]] = [otherWords[j], otherWords[i]];
      }

      const distractors = otherWords.slice(0, 3).map((w) => ({
        id: w.id,
        hanzi: w.hanzi,
        pinyin: w.pinyin,
        hanviet: w.hanviet,
        meaningVi: w.meaningVi,
      }));

      // Gộp 1 đúng + 3 nhiễu và xáo trộn vị trí A, B, C, D
      const options: ListeningOption[] = [correctOption, ...distractors];
      for (let i = options.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [options[i], options[j]] = [options[j], options[i]];
      }

      exercises.push({
        id: item.id,
        targetWord: correctOption,
        options,
        exampleSentence: item.exampleHanzi
          ? {
              hanzi: item.exampleHanzi,
              pinyin: item.examplePinyin || "",
              meaningVi: item.exampleVi || "",
            }
          : undefined,
      });
    }

    return {
      success: true,
      exercises,
    };
  } catch (err) {
    console.error("Lỗi khi lấy bài tập luyện nghe:", err);
    return {
      success: false,
      error: "Không thể nạp bài tập luyện nghe lúc này",
    };
  }
}
