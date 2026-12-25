import inventory from "./source-inventory.json";

export type TrackId = "hanyu" | "spoken" | "hsk";
export type SourceStatus = "inventory-only" | "outline-verified" | "reviewed";
export type LessonRef = Readonly<{ track: TrackId; volume: number; lesson: number }>;

export function lessonKey(ref: LessonRef): string {
  if (
    !["hanyu", "spoken", "hsk"].includes(ref.track) ||
    !Number.isSafeInteger(ref.volume) ||
    ref.volume < 1 ||
    !Number.isSafeInteger(ref.lesson) ||
    ref.lesson < 1
  ) {
    throw new Error("Invalid lesson reference");
  }
  return `${ref.track}/v${ref.volume}/l${ref.lesson}`;
}

// Tracks are independent of exam levels. An HSK textbook edition is not
// inferred from Hanyu volume numbers or from the existing HSK 2.0 deck.
export const curriculumTracks = [
  { id: "hanyu", title: "Giáo trình Hán ngữ", role: "core", status: "outline-verified" },
  {
    id: "spoken",
    title: "Hán ngữ khẩu ngữ tốc thành",
    role: "supplement",
    status: "inventory-only",
  },
  { id: "hsk", title: "Giáo trình HSK", role: "exam", status: "awaiting-source" },
] as const;

export const sourceInventory = inventory;

// Own topic summaries derived from the verified table of contents, not
// reproduced dialogues/exercises. Book 1, new edition, upper volume.
// PDF pp. 13–18 contain the TOC; printed p. 1 starts on PDF p. 19.
const topics = [
  ["Chào hỏi và làm quen với phát âm", 1],
  ["Nhận xét về việc học tiếng Trung", 13],
  ["Hẹn gặp lại và mở rộng ngữ âm", 19],
  ["Hỏi điểm đến", 28],
  ["Giới thiệu giáo viên", 37],
  ["Nói về việc học tiếng Trung", 46],
  ["Hỏi và đáp về đồ ăn", 56],
  ["Hỏi giá hàng hóa", 63],
  ["Trao đổi tiền tệ", 70],
  ["Hỏi nơi ở", 76],
  ["Giới thiệu thân phận học sinh", 86],
  ["Hỏi nơi học tập", 98],
  ["Phân biệt sự vật và phủ định", 110],
  ["So sánh mới và cũ", 124],
  ["Hỏi số lượng người", 137],
] as const;

export const hanyuVolumeOne = {
  track: "hanyu",
  volume: 1,
  editionLabel: "Tập 1 – Quyển thượng, phiên bản mới (theo bìa)",
  sourcePdfPages: 177,
  tocPdfPages: [13, 18],
  lessons: topics.map(([topic, printedStart], i) => ({
    key: lessonKey({ track: "hanyu", volume: 1, lesson: i + 1 }),
    lesson: i + 1,
    topic,
    printedStart,
    pdfStart: printedStart + 18,
    status: "outline-verified" as const,
    audioStatus: "filename-match-only" as const,
  })),
} as const;

// An independently authored prototype. Not a verified full textbook lesson
// and not approved for public release; no textbook audio or images embedded.
export const greetingPilot = {
  lessonKey: "hanyu/v1/l1",
  revision: 1,
  publication: "draft",
  sourceReadPdfPages: [19, 20, 21],
  goals: [
    "Nhận ra lời chào thông dụng và tự chào một người.",
    "Phân biệt b/p, d/t, g/k bằng hiện tượng bật hơi.",
    "Nhận diện bốn thanh điệu trong Pinyin.",
  ],
  examples: [
    { hanzi: "你", pinyin: "nǐ", meaning: "bạn; đại từ ngôi thứ hai" },
    { hanzi: "好", pinyin: "hǎo", meaning: "tốt; ổn" },
    { hanzi: "你好", pinyin: "nǐ hǎo", meaning: "xin chào" },
    { hanzi: "白", pinyin: "bái", meaning: "trắng" },
    { hanzi: "马", pinyin: "mǎ", meaning: "ngựa" },
  ],
  checks: [
    {
      id: "tone-1",
      prompt: "Dấu thanh nào biểu thị thanh 2?",
      choices: ["ā", "á", "ǎ", "à"],
      answer: 1,
      explanation: "Thanh 2 có đường cao độ đi lên.",
    },
    {
      id: "aspiration-1",
      prompt: "Trong cặp b và p, âm nào bật hơi mạnh hơn?",
      choices: ["b", "p"],
      answer: 1,
      explanation: "Pinyin p là âm tắc môi bật hơi.",
    },
    {
      id: "greeting-1",
      prompt: "Chọn cách chào một người khi mới gặp.",
      choices: ["你好", "马", "白"],
      answer: 0,
      explanation: "你好 là lời chào thông dụng.",
    },
  ],
} as const;

// Verified against the supplied book's printed p. 1 (PDF p. 19).
// A conventional two-turn greeting, with learner-facing glosses.
export const greetingReading = {
  lessonKey: "hanyu/v1/l1",
  sourcePdfPage: 19,
  printedPage: 1,
  lines: [
    { speaker: "A", hanzi: "你好！", pinyin: "Nǐ hǎo!", meaning: "Xin chào!" },
    { speaker: "B", hanzi: "你好！", pinyin: "Nǐ hǎo!", meaning: "Xin chào!" },
  ],
} as const;
