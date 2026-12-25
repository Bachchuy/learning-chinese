// Absolute source timestamps are converted to the exact start of each cut MP3.
export type ReadingCue = { line: number; from: number; to: number; start: number; end: number };
export type CueMap = Readonly<Record<string, readonly ReadingCue[]>>;
export function activeReadingCue(
  cues: readonly ReadingCue[] | undefined,
  time: number
): ReadingCue | null {
  if (!cues || !Number.isFinite(time) || time < 0) return null;
  return cues.find((c) => time >= c.start && time < c.end) ?? null;
}
type SourceCue = readonly [line: number, from: number, to: number, start: number, end: number];
function relative(cues: readonly SourceCue[], start: number, end: number): ReadingCue[] {
  return cues
    .filter((c) => c[3] < end && c[4] > start)
    .map(([line, from, to, a, b]) => ({
      line,
      from,
      to,
      start: Math.max(0, a - start),
      end: Math.min(end, b) - start,
    }));
}
// Lesson 2: ASR character timestamps, checked against the exact dialogue and
// FFmpeg speech intervals. ASR estimates; not human-verified phoneme timing.
const l2: readonly SourceCue[] = [
  [0, 0, 1, 11.09, 11.35],
  [0, 1, 2, 11.35, 11.77],
  [0, 2, 3, 11.77, 12.03],
  [1, 0, 1, 14.09, 14.28],
  [1, 1, 2, 14.28, 14.62],
  [2, 0, 1, 16.8, 17.08],
  [2, 1, 2, 17.08, 17.38],
  [2, 2, 3, 17.38, 17.92],
  [2, 3, 4, 17.92, 18.18],
  [3, 0, 1, 19.51, 19.7],
  [3, 1, 2, 19.7, 19.98],
  [3, 2, 3, 19.98, 20.28],
];
const l2Cuts = [
  [10.95, 12.21],
  [13.95, 14.91],
  [16.66, 18.36],
  [19.37, 20.61],
] as const;
export const lessonTwoReadingCues: CueMap = {
  reading: relative(l2, 10.8, 20.7),
  ...Object.fromEntries(
    l2Cuts.map(([a, b], i) => [
      "line-" + i,
      relative(
        l2.filter((c) => c[0] === i),
        a,
        b
      ),
    ])
  ),
};
// Lesson 1 ASR reports both greeting syllables as one word. Highlight the
// verified group, not a guessed character boundary.
const l1: readonly SourceCue[] = [
  [0, 0, 2, 15.08, 15.76],
  [1, 0, 2, 17.28, 17.64],
];
export const lessonOneReadingCues: CueMap = {
  reading: relative(l1, 15, 18.25),
  "reading-a": relative(
    l1.filter((c) => c[0] === 0),
    15,
    16.18
  ),
  "reading-b": relative(
    l1.filter((c) => c[0] === 1),
    17.05,
    18.25
  ),
};
// Explicit syllable/character pairs preserve normal Pinyin word spacing.
export const lessonTwoReadingTokens = [
  {
    hanzi: ["你", "忙", "吗"],
    pinyin: ["Nǐ ", "máng ", "ma"],
    punctuation: "？",
    pinyinPunctuation: "?",
  },
  { hanzi: ["很", "忙"], pinyin: ["Hěn ", "máng"], punctuation: "。", pinyinPunctuation: "." },
  {
    hanzi: ["汉", "语", "难", "吗"],
    pinyin: ["Hàn", "yǔ ", "nán ", "ma"],
    punctuation: "？",
    pinyinPunctuation: "?",
  },
  {
    hanzi: ["不", "太", "难"],
    pinyin: ["Bú ", "tài ", "nán"],
    punctuation: "。",
    pinyinPunctuation: ".",
  },
] as const;
export const greetingTokens = {
  hanzi: ["你", "好"],
  pinyin: ["Nǐ ", "hǎo"],
  punctuation: "！",
  pinyinPunctuation: "!",
} as const;
