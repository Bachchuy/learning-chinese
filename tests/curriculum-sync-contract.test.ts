import test from "node:test";
import assert from "node:assert/strict";
import type { LessonV2 } from "../src/core/curriculum/lesson-v2";
import { loadHanyuReleaseLesson } from "../src/core/curriculum/hanyu-release";
import {
  extractLessonVocab,
  isValidLessonRecord,
  MAX_PROGRESS_FIELDS_BYTES,
  VALID_HANYU_KEY,
  VALID_LESSON_KEY,
} from "../src/core/curriculum/vocab-export";

test("isValidLessonRecord accepts valid records and rejects malformed or oversized payloads", () => {
  assert.equal(isValidLessonRecord({ version: 1, fields: { a: 1 }, updatedAt: 100 }), true);
  assert.equal(
    isValidLessonRecord({ version: 1, fields: { a: 1 }, updatedAt: 100, completedAt: 50 }),
    true
  );

  assert.equal(isValidLessonRecord(null), false);
  assert.equal(isValidLessonRecord([]), false);
  assert.equal(isValidLessonRecord({ version: 2, fields: {}, updatedAt: 100 }), false);
  assert.equal(isValidLessonRecord({ version: 1, fields: [], updatedAt: 100 }), false);
  assert.equal(isValidLessonRecord({ version: 1, fields: null, updatedAt: 100 }), false);
  assert.equal(isValidLessonRecord({ version: 1, fields: {}, updatedAt: Number.NaN }), false);
  assert.equal(isValidLessonRecord({ version: 1, fields: {}, updatedAt: Infinity }), false);
  assert.equal(
    isValidLessonRecord({ version: 1, fields: {}, updatedAt: 100, completedAt: Number.NaN }),
    false
  );
  assert.equal(
    isValidLessonRecord({
      version: 1,
      fields: { blob: "x".repeat(MAX_PROGRESS_FIELDS_BYTES + 10) },
      updatedAt: 100,
    }),
    false
  );
});

test("VALID_HANYU_KEY and VALID_LESSON_KEY validate expected shapes", () => {
  assert.ok(VALID_HANYU_KEY.test("hanyu/v1/l1"));
  assert.ok(VALID_HANYU_KEY.test("hanyu/v6/l26"));
  assert.equal(VALID_HANYU_KEY.test("hanyu/v7/l1"), false);
  assert.equal(VALID_HANYU_KEY.test("hanyu/v1/l0"), false);
  assert.equal(VALID_HANYU_KEY.test("hanyu/v1/l01"), false);
  assert.ok(VALID_LESSON_KEY.test("hanyu/v1/l1"));
  assert.equal(VALID_LESSON_KEY.test("../escape"), false);
  assert.equal(VALID_LESSON_KEY.test("A".repeat(65)), false);
});

test("extractLessonVocab deduplicates, skips empty fields, and normalizes pinyin and hanviet", () => {
  const mockLesson: LessonV2 = {
    schemaVersion: 2,
    lessonKey: "hanyu/v1/l1",
    titleHanzi: "你好",
    titleVi: "Xin chào",
    pdfStart: 1,
    pdfEnd: 2,
    goals: [],
    coverage: [],
    unresolved: [],
    blocks: [
      {
        id: "b1",
        kind: "reading",
        format: "dialogue",
        title: "Bài khóa",
        sourceHeading: "",
        pages: [1],
        origin: "source",
        items: [{ id: "r1", page: 1, hanzi: "你好", meaning: "không lấy từ reading" }],
      },
      {
        id: "b2",
        kind: "vocabulary",
        format: "vocabulary",
        title: "Từ mới",
        sourceHeading: "",
        pages: [1],
        origin: "source",
        items: [
          { id: "v1", page: 1, hanzi: " 你好 ", pinyin: "nǐ hǎo", hanViet: "nhĩ hảo", meaning: "xin chào" },
          { id: "v2", page: 1, hanzi: "你好", pinyin: "nǐ hǎo", meaning: "trùng hanzi" },
          { id: "v3", page: 1, hanzi: "   ", pinyin: "x", meaning: "bỏ qua" },
          { id: "v4", page: 1, hanzi: "好", pinyin: "hǎo", meaning: "   " },
          { id: "v5", page: 1, hanzi: "八", pinyin: "bā", hanViet: "bát", meaning: "số tám" },
        ],
      },
    ],
  };
  assert.deepEqual(extractLessonVocab(mockLesson), [
    { hanzi: "你好", pinyin: "nǐ hǎo", pinyinClean: "ni hao", hanviet: "NHĨ HẢO", meaningVi: "xin chào" },
    { hanzi: "八", pinyin: "bā", pinyinClean: "ba", hanviet: "BÁT", meaningVi: "số tám" },
  ]);
});

test("extractLessonVocab returns valid non-empty vocabulary from real released Hanyu lesson 1", async () => {
  const loaded = await loadHanyuReleaseLesson(1, 1, "");
  assert.ok(loaded);
  const vocab = extractLessonVocab(loaded.lesson);
  assert.ok(vocab.length > 0);
  const unique = new Set(vocab.map((item) => item.hanzi));
  assert.equal(unique.size, vocab.length);
  for (const item of vocab) {
    assert.ok(item.hanzi.length > 0);
    assert.ok(item.meaningVi.length > 0);
    assert.ok(item.pinyinClean.length > 0);
  }
});
