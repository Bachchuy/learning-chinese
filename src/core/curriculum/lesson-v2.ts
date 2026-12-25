import type { GrammarRole } from "./grammar-pattern";

export const blockKinds = [
  "reading",
  "vocabulary",
  "grammar",
  "wordUsage",
  "notes",
  "phonetics",
  "comprehension",
  "exercises",
  "writing",
  "quiz",
  "other",
] as const;

export type BlockKind = (typeof blockKinds)[number];

export type Format =
  | "dialogue"
  | "paragraph"
  | "vocabulary"
  | "grammar-pattern"
  | "word-usage"
  | "note"
  | "tone"
  | "matrix"
  | "stress"
  | "intonation"
  | "sandhi"
  | "contrast"
  | "pronunciation"
  | "word-bank"
  | "cloze"
  | "multiple-choice"
  | "match"
  | "ordering"
  | "rewrite"
  | "dialogue-completion"
  | "comprehension"
  | "open-writing"
  | "stroke-writing"
  | "other";

export type Segment = { text: string; role: GrammarRole };
export type Example = { hanzi: string; pinyin: string; meaning: string; segments: Segment[] };
export type Choice = { id: string; text: string };

export type LessonItem = {
  id: string;
  page: number;
  title?: string;
  hanzi?: string;
  pinyin?: string;
  hanViet?: string;
  meaning?: string;
  speaker?: string;
  wordType?: string;
  explanation?: string;
  formula?: Segment[];
  examples?: Example[];
  constraints?: string[];
  collocations?: string[];
  prompt?: string;
  options?: Choice[];
  answer?: string[];
  answerSource?: "none" | "model-suggested" | "source-key" | "open-ended";
  answerPage?: number;
  rows?: string[][];
  columns?: string[];
  readingRef?: string;
};

export type LessonBlock = {
  id: string;
  kind: BlockKind;
  format: Format;
  title: string;
  sourceHeading: string;
  pages: number[];
  origin: "source" | "supplement";
  instructions?: string;
  wordBank?: Choice[];
  items: LessonItem[];
};

export type LessonV2 = {
  schemaVersion: 2;
  lessonKey: string;
  titleHanzi: string;
  titleVi: string;
  pdfStart: number;
  pdfEnd: number;
  goals: string[];
  blocks: LessonBlock[];
  coverage: { page: number; blockIds: string[]; unreadable: string[] }[];
  unresolved: string[];
};

export const blockLabels: Record<BlockKind, string> = {
  reading: "Bài khóa",
  vocabulary: "Từ mới",
  grammar: "Ngữ pháp",
  wordUsage: "Cách dùng từ",
  notes: "Chú thích",
  phonetics: "Ngữ âm",
  comprehension: "Đọc hiểu",
  exercises: "Luyện tập",
  writing: "Tập viết",
  quiz: "Kiểm tra",
  other: "Nội dung khác",
};

export function moduleList(d: LessonV2) {
  return [...new Set(d.blocks.map((b) => b.kind))].map((kind) => ({
    kind,
    label: blockLabels[kind],
    blocks: d.blocks.filter((b) => b.kind === kind),
  }));
}

export type VerifiedAudio = {
  src: string;
  durationMs: number;
  verified: true;
  cues: {
    itemId: string;
    startMs: number;
    endMs: number;
    tokens: { text: string; pinyin: string; startMs: number; endMs: number }[];
  }[];
};

export function activeAudioToken(audio: VerifiedAudio | undefined, itemId: string, timeMs: number) {
  return (
    audio?.cues
      .find((c) => c.itemId === itemId && timeMs >= c.startMs && timeMs < c.endMs)
      ?.tokens.findIndex((t) => timeMs >= t.startMs && timeMs < t.endMs) ?? -1
  );
}
