import audioCredits from "../../../../public/audio/hanyu/v1/l1-native-v2/credits.json";

export const LESSON_ONE_SECTIONS = [
  "Mục tiêu",
  "Bài khóa",
  "Từ vựng",
  "Phát âm",
  "Tập viết",
  "Kiểm tra",
];

export const LESSON_ONE_TONES = [
  { n: 1, mark: "jī", label: "Cao, ngang", path: "M12 14 L76 14" },
  { n: 2, mark: "jí", label: "Đi lên", path: "M12 54 L76 14" },
  { n: 3, mark: "jǐ", label: "Hạ rồi lên", path: "M12 31 Q34 68 45 58 L76 14" },
  { n: 4, mark: "jì", label: "Rơi xuống", path: "M12 14 L76 62" },
];

export const LESSON_ONE_TONE_LABELS = [
  ["ā", "ī", "ū"],
  ["á", "í", "ú"],
  ["ǎ", "ǐ", "ǔ"],
  ["à", "ì", "ù"],
];

export const LESSON_ONE_CLIPS: Record<string, string> = {
  你: "ni",
  好: "hao",
  你好: "nihao",
  白: "bai",
  马: "ma",
  tone1: "tone1",
  tone2: "tone2",
  tone3: "tone3",
  tone4: "tone4",
  "b / p": "bp",
  "d / t": "dt",
  "g / k": "gk",
};

export function availableClip(target: string) {
  return Object.hasOwn(audioCredits, LESSON_ONE_CLIPS[target]);
}

export const LESSON_ONE_PAIRS = [
  { label: "b / p", example: "bǎo / pǎo" },
  { label: "d / t", example: "dài / tài" },
  { label: "g / k", example: "gù / kù" },
];

export const lessonOnePrimaryClass =
  "inline-flex min-h-12 items-center justify-center gap-2 rounded-lg bg-[var(--primary)] px-5 text-sm font-semibold text-white hover:bg-[var(--primary-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--primary)] disabled:opacity-40";

export const lessonOneSecondaryClass =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-[#8190A6] bg-white px-4 text-sm font-medium text-[#0F172A] hover:bg-[#F8FAFC] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--primary)]";
