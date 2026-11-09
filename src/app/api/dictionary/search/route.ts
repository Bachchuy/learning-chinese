import { NextRequest, NextResponse, connection } from "next/server";
import { db } from "@/server/db";
import { words } from "@/server/db/schema";
import { normalizeSearchQuery } from "@/core/search-normalize";

type WordRecord = typeof words.$inferSelect;

// In-Memory Cache cho từ điển: Tra từ tức thì (< 2ms) thay vì query SQL từ xa (850ms)
let cachedDictionaryWords: WordRecord[] | null = null;
let lastDictCacheTime = 0;
const DICT_CACHE_TTL = 1000 * 60 * 30; // 30 phút

async function getDictionaryWords(): Promise<WordRecord[]> {
  const now = Date.now();
  if (cachedDictionaryWords && now - lastDictCacheTime < DICT_CACHE_TTL) {
    return cachedDictionaryWords;
  }

  const all = await db.select().from(words);
  cachedDictionaryWords = all;
  lastDictCacheTime = now;
  return cachedDictionaryWords;
}

export async function GET(request: NextRequest) {
  await connection();
  try {
    const searchParams = request.nextUrl.searchParams;
    const q = searchParams.get("q") || searchParams.get("query") || "";
    const mode = searchParams.get("mode") || "all";

    if (!q || !q.trim()) {
      return NextResponse.json({ results: [] });
    }

    const normalized = normalizeSearchQuery(q);
    const pinyinNoSpace = normalized.cleanPinyin.replace(/\s+/g, "").toLowerCase();
    const cleanPinyinLower = normalized.cleanPinyin.toLowerCase();
    const trimmedLower = normalized.trimmed.toLowerCase();
    const cleanViLower = normalized.cleanVietnamese.toLowerCase();

    const allWords = await getDictionaryWords();
    let results: WordRecord[] = [];

    // 1. Chế độ CHỈ TRA TRUNG -> VIỆT (Chữ Hán & Pinyin)
    if (mode === "zh-vi") {
      if (normalized.isHanzi) {
        results = allWords.filter(
          (w) =>
            w.hanzi.includes(normalized.trimmed) ||
            (w.traditional && w.traditional.includes(normalized.trimmed))
        );
      } else {
        results = allWords.filter((w) => {
          const pClean = (w.pinyinClean || "").toLowerCase();
          const pFull = (w.pinyin || "").toLowerCase();
          return (
            pClean.includes(cleanPinyinLower) ||
            pClean.includes(pinyinNoSpace) ||
            pFull.includes(cleanPinyinLower)
          );
        });
      }
    }
    // 2. Chế độ CHỈ TRA VIỆT -> TRUNG (Nghĩa tiếng Việt & Âm Hán-Việt)
    else if (mode === "vi-zh") {
      results = allWords.filter((w) => {
        const mVi = (w.meaningVi || "").toLowerCase();
        const hv = (w.hanviet || "").toLowerCase();
        return (
          mVi.includes(trimmedLower) ||
          mVi.includes(cleanViLower) ||
          hv.includes(trimmedLower) ||
          hv.includes(cleanViLower)
        );
      });
    }
    // 3. Chế độ TẤT CẢ (Tìm kiếm thông minh hỗn hợp)
    else {
      if (normalized.isHanzi) {
        results = allWords.filter(
          (w) =>
            w.hanzi.includes(normalized.trimmed) ||
            (w.traditional && w.traditional.includes(normalized.trimmed))
        );
      } else {
        results = allWords.filter((w) => {
          const pClean = (w.pinyinClean || "").toLowerCase();
          const pFull = (w.pinyin || "").toLowerCase();
          const mVi = (w.meaningVi || "").toLowerCase();
          const hv = (w.hanviet || "").toLowerCase();

          return (
            pClean.includes(cleanPinyinLower) ||
            pClean.includes(pinyinNoSpace) ||
            pFull.includes(cleanPinyinLower) ||
            mVi.includes(trimmedLower) ||
            mVi.includes(cleanViLower) ||
            hv.includes(trimmedLower) ||
            hv.includes(cleanViLower)
          );
        });
      }
    }

    return NextResponse.json({ results: results.slice(0, 20) });
  } catch (error) {
    // Không nuốt tín hiệu nội bộ của Next.js (như NEXT_PRERENDER_INTERRUPTED, NEXT_REDIRECT)
    if (error && typeof error === "object" && "digest" in error) {
      throw error;
    }
    console.error("Lỗi API search:", error);
    return NextResponse.json(
      { error: "Đã xảy ra lỗi khi tìm kiếm" },
      { status: 500 }
    );
  }
}
