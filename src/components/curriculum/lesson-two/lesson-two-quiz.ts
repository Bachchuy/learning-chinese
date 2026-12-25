import { lessonTwoWords } from "@/core/curriculum/lesson-two";

export const LESSON_TWO_ENDPOINT = "/api/local-textbook-audio/hanyu/v1/l2";

export const lessonTwoButtonClass =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-slate-400 px-3 text-sm font-semibold hover:bg-slate-50 focus-visible:outline-2";

export const lessonTwoPrimaryClass =
  "inline-flex min-h-12 items-center justify-center gap-2 rounded-lg bg-[var(--primary)] px-5 text-sm font-semibold text-white hover:bg-[var(--primary-hover)] focus-visible:outline-2 disabled:opacity-40";

export const LESSON_TWO_SECTIONS = [
  "Bài khóa",
  "Từ mới",
  "Ngữ âm",
  "Chú thích",
  "Luyện tập",
  "Tập viết",
  "Kiểm tra",
];

const questions = lessonTwoWords.map((w, i) => ({
  prompt: "Chọn chữ có nghĩa: " + w[4],
  correct: i,
  options: [i, (i + 1) % 14, (i + 4) % 14].sort((a, b) => ((a * 7 + i) % 17) - ((b * 7 + i) % 17)),
}));

const extra = [
  { prompt: "Điền từ còn thiếu: 你忙___？", correct: 1, options: [2, 1, 5] },
  { prompt: "Trong câu “___ 忙。” (Rất bận), điền từ nào?", correct: 2, options: [4, 5, 2] },
  { prompt: "Từ nào có nghĩa là nam giới?", correct: 10, options: [9, 10, 7] },
  {
    prompt: "Trong lời hỏi thăm “你___好吗？” (Mẹ bạn khỏe không?), điền từ nào?",
    correct: 7,
    options: [7, 6, 11],
  },
];

export const lessonTwoQuizQuestions = [...questions, ...extra];

export type SourceExercises = {
  tones: string[][];
  toneWords: number[];
  neutral: string[];
  half: string[];
  contrast: string[];
  read: string[];
  answer: { prompt: string; examples: string[] }[];
  complete: { prompt: string; examples: string[] }[];
};

export const lessonTwoWritingWords = lessonTwoWords.map(([hanzi, pinyin, , , meaning]) => ({
  hanzi,
  pinyin,
  meaning,
}));
