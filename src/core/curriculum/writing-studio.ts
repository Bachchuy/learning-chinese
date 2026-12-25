import { lessonOneWords, lessonOneWritingChars } from "./lesson-one";
import { lessonTwoWords, lessonTwoReading, writingChars } from "./lesson-two";
import { normalizePinyin } from "./active-learning";
import type { LessonV2 } from "./lesson-v2";
export type PracticeWord = {
  id: string;
  hanzi: string;
  pinyin: string;
  syllables: readonly string[];
  meaning: string;
  hanViet?: string;
  audio?: string;
  write: boolean;
  writingOnly?: boolean;
};
export type Sentence = { id: string; hanzi: string; meaning: string; parts: readonly string[] };
export type PracticeLesson = {
  key: string;
  title: string;
  words: PracticeWord[];
  sentences: Sentence[];
};
export const modes = ["pinyin", "typing", "handwriting", "dictation", "ordering"] as const;
export type Mode = (typeof modes)[number];
export const modeLabels: Record<Mode, string> = {
  pinyin: "Nhập Pinyin",
  typing: "Gõ Hán tự",
  handwriting: "Viết tay",
  dictation: "Nghe – viết",
  ordering: "Ghép câu",
};
export type WritingEvent = {
  id: string;
  taskId: string;
  mode: Mode;
  result: "independent" | "assisted" | "retry";
  at: number;
};
const one = lessonOneWords.map((w, i) => ({
  ...w,
  id: "w" + i,
  syllables: w.pinyin.split(" "),
  audio: "/api/local-textbook-audio/hanyu/v1/l1?clip=" + w.clip,
  write: Array.from(w.hanzi).length === 1 && lessonOneWritingChars.some((c) => c === w.hanzi),
}));
const twoSyllables = [
  ["máng"],
  ["ma"],
  ["hěn"],
  ["hàn", "yǔ"],
  ["nán"],
  ["tài"],
  ["bà", "ba"],
  ["mā", "ma"],
  ["tā"],
  ["tā"],
  ["nán"],
  ["gē", "ge"],
  ["dì", "di"],
  ["mèi", "mei"],
] as const;
const two: PracticeWord[] = lessonTwoWords.map(([hanzi, pinyin, hanViet, , meaning], i) => ({
  id: "w" + i,
  hanzi,
  pinyin,
  hanViet,
  meaning,
  syllables: twoSyllables[i],
  write: Array.from(hanzi).length === 1 && writingChars.some((c) => c === hanzi),
  audio: "/api/local-textbook-audio/hanyu/v1/l2?clip=word-" + i,
}));
// Extra writing targets from the printed writing list, with concise editorial prompts.
two.push(
  ...[
    ["汉", "hàn", "Hán; chỉ tiếng Hán hoặc người Hán"],
    ["语", "yǔ", "Ngôn ngữ"],
    ["妈", "mā", "Mẹ"],
    ["爸", "bà", "Bố"],
  ].map(([hanzi, pinyin, meaning]) => ({
    id: "char-" + hanzi,
    hanzi,
    pinyin,
    meaning,
    syllables: [pinyin],
    write: true,
    writingOnly: true,
  }))
);
export const pilotLessons: PracticeLesson[] = [
  {
    key: "hanyu/v1/l1",
    title: "你好 · Xin chào",
    words: one,
    sentences: [{ id: "s0", hanzi: "你好", meaning: "Xin chào", parts: ["你", "好"] }],
  },
  {
    key: "hanyu/v1/l2",
    title: "汉语不太难 · Tiếng Hán không khó lắm",
    words: two,
    sentences: lessonTwoReading.map(([, hanzi, , meaning], i) => ({
      id: "s" + i,
      hanzi,
      meaning,
      parts: [
        ["你", "忙", "吗"],
        ["很", "忙"],
        ["汉语", "难", "吗"],
        ["不太", "难"],
      ][i],
    })),
  },
];
// Adapter accepts only an externally reviewed lesson; never infer approval from schema validity.
export function fromReviewedLesson(
  lesson: LessonV2,
  stage: "extracted" | "source-reviewed" | "audio-reviewed" | "accepted"
): PracticeLesson | null {
  if (
    stage !== "accepted" ||
    lesson.unresolved.length ||
    lesson.coverage.some((c) => c.unreadable.length)
  )
    return null;
  const writing = new Set(
    lesson.blocks.filter((b) => b.kind === "writing").flatMap((b) => b.items.map((i) => i.hanzi))
  );
  const words = lesson.blocks
    .filter((b) => b.kind === "vocabulary")
    .flatMap((b) =>
      b.items.flatMap((i) => {
        if (!i.hanzi || !i.pinyin || !i.meaning) return [];
        const syllables = i.pinyin.trim().split(/\s+/);
        // Ambiguous unsegmented polyphonic input remains study material, not automatically graded.
        return [
          {
            id: b.id + ":" + i.id,
            hanzi: i.hanzi,
            pinyin: i.pinyin,
            meaning: i.meaning,
            hanViet: i.hanViet,
            syllables:
              syllables.length === Array.from(i.hanzi).length &&
              syllables.every((s) => normalizePinyin(s) !== null)
                ? syllables
                : [],
            write: Array.from(i.hanzi).length === 1 && writing.has(i.hanzi),
          },
        ];
      })
    );
  return {
    key: lesson.lessonKey,
    title: lesson.titleHanzi + " · " + lesson.titleVi,
    words,
    sentences: [],
  };
}
// Parse against known syllable boundaries. Support joined marked and numbered forms; retain tones.
const toneMarks: Record<string, string> = {
  "\u0304": "1",
  "\u0301": "2",
  "\u030c": "3",
  "\u0300": "4",
};
function scan(value: string) {
  const letters: { c: string; tone?: string }[] = [],
    digits = new Map<number, string>(),
    boundaries = new Set<number>();
  for (const c of value
    .trim()
    .toLowerCase()
    .replace(/u:/g, "ü")
    .replace(/v/g, "ü")
    .normalize("NFD")) {
    if (/[a-z]/.test(c)) letters.push({ c });
    else if (c === "\u0308") {
      const last = letters.at(-1);
      if (!last || last.c !== "u" || digits.has(letters.length)) return null;
      last.c = "ü";
    } else if (toneMarks[c]) {
      const last = letters.at(-1);
      if (!last || last.tone || digits.has(letters.length)) return null;
      last.tone = toneMarks[c];
    } else if (/[0-5]/.test(c)) {
      if (!letters.length || digits.has(letters.length)) return null;
      digits.set(letters.length, c === "0" ? "5" : c);
      boundaries.add(letters.length);
    } else if (/[\s'’]/.test(c)) {
      if (letters.length) boundaries.add(letters.length);
    } else return null;
  }
  return { letters, digits, boundaries };
}
export function matchesWordPinyin(value: string, syllables: readonly string[]) {
  const expected = syllables.map((s) => normalizePinyin(s));
  if (!expected.length || expected.some((s) => !s)) return false;
  const input = scan(value);
  if (!input) return false;
  let start = 0;
  const ends = new Set<number>();
  for (const target of expected) {
    const t = target!;
    const end = start + Array.from(t.slice(0, -1)).length;
    ends.add(end);
    const chunk = input.letters.slice(start, end);
    const marks = chunk.filter((l) => l.tone).map((l) => l.tone);
    const digit = input.digits.get(end);
    if (
      marks.length > 1 ||
      (digit && marks.length) ||
      chunk.map((l) => l.c).join("") + (digit ?? marks[0] ?? "5") !== t
    )
      return false;
    start = end;
  }
  return start === input.letters.length && [...input.boundaries].every((b) => ends.has(b));
}
export function imeCode(pinyin: string) {
  return pinyin
    .toLowerCase()
    .replace(/u:/g, "ü")
    .replace(/v/g, "ü")
    .normalize("NFD")
    .replace(/[\u0304\u0301\u030c\u0300]/g, "")
    .replace(/[\s'’0-5]/g, "")
    .normalize("NFC");
}
export function candidates(query: string, words: readonly PracticeWord[]) {
  const code = imeCode(query);
  if (!code || !/^([a-zü]+)$/.test(code)) return [];
  const hits = words.filter((w) => imeCode(w.pinyin) === code);
  return [...new Map(hits.map((w) => [w.hanzi, w])).values()]
    .sort((a, b) => a.hanzi.localeCompare(b.hanzi, "zh"))
    .slice(0, 12);
}
export function tasksFor(lesson: PracticeLesson, mode: Mode) {
  if (mode === "ordering") return lesson.sentences.map((s) => s.id);
  const pronunciation = (w: PracticeWord) => w.syllables.map((s) => normalizePinyin(s)).join(" ");
  const lexicon = [...pilotLessons.flatMap((l) => l.words), ...lesson.words].filter(
    (w) => !w.writingOnly
  );
  return lesson.words
    .filter((w) =>
      mode === "handwriting"
        ? w.write
        : !w.writingOnly &&
          (mode === "dictation"
            ? !!w.audio &&
              w.syllables.length > 0 &&
              !lexicon.some(
                (other) => other.hanzi !== w.hanzi && pronunciation(other) === pronunciation(w)
              )
            : mode === "pinyin"
              ? w.syllables.length > 0
              : true)
    )
    .map((w) => w.id);
}
export function nextTask(ids: readonly string[], events: readonly WritingEvent[], mode: Mode) {
  const last = new Map(events.filter((e) => e.mode === mode).map((e) => [e.taskId, e.result]));
  return (
    ids.find((id) => last.get(id) === "retry") ??
    ids.find((id) => !last.has(id)) ??
    ids.find((id) => last.get(id) === "assisted") ??
    ids[0] ??
    null
  );
}
export function orderedParts(parts: readonly string[], selection: readonly number[]) {
  return (
    selection.length === parts.length &&
    new Set(selection).size === parts.length &&
    selection.every(
      (n, i) => Number.isInteger(n) && n >= 0 && n < parts.length && parts[n] === parts[i]
    )
  );
}
