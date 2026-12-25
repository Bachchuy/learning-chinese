import { removePinyinTones } from "@/core/search-normalize";
import type { LessonV2 } from "./lesson-v2";
import type { LocalLessonRecord } from "./progress-local";

export const VALID_HANYU_KEY = /^hanyu\/v([1-6])\/l([1-9][0-9]?)$/;
export const VALID_LESSON_KEY = /^[a-z0-9/_-]{1,64}$/;
export const MAX_PROGRESS_FIELDS_BYTES = 65_536;

export type ExportedVocabItem = {
  hanzi: string;
  pinyin: string;
  pinyinClean: string;
  hanviet: string;
  meaningVi: string;
};

export function isValidLessonRecord(value: unknown): value is LocalLessonRecord {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return false;
  }
  const record = value as Partial<LocalLessonRecord>;
  if (
    record.version !== 1 ||
    !record.fields ||
    typeof record.fields !== "object" ||
    Array.isArray(record.fields) ||
    !Number.isFinite(record.updatedAt)
  ) {
    return false;
  }
  if (record.completedAt !== undefined && !Number.isFinite(record.completedAt)) {
    return false;
  }
  try {
    return JSON.stringify(record.fields).length <= MAX_PROGRESS_FIELDS_BYTES;
  } catch {
    return false;
  }
}

export function extractLessonVocab(lesson: LessonV2): ExportedVocabItem[] {
  const byHanzi = new Map<string, ExportedVocabItem>();
  for (const block of lesson.blocks) {
    if (block.kind !== "vocabulary") {
      continue;
    }
    for (const item of block.items) {
      const hanzi = item.hanzi?.trim();
      const meaningVi = item.meaning?.trim();
      if (!hanzi || !meaningVi || byHanzi.has(hanzi)) {
        continue;
      }
      const pinyin = item.pinyin?.trim() ?? "";
      byHanzi.set(hanzi, {
        hanzi,
        pinyin,
        pinyinClean: removePinyinTones(pinyin).replace(/\s+/g, " ").trim(),
        hanviet: item.hanViet?.trim().toUpperCase() ?? "",
        meaningVi,
      });
    }
  }
  return [...byHanzi.values()];
}
