// Canonical lesson contract. Source extraction remains a draft until reviewed.
export const lessonSections = [
  { id: "reading", label: "Bài khóa", hanzi: "课文" },
  { id: "vocabulary", label: "Từ mới", hanzi: "生词" },
  { id: "phonetics", label: "Ngữ âm", hanzi: "语音" },
  { id: "notes", label: "Chú thích", hanzi: "注释" },
  { id: "exercises", label: "Luyện tập", hanzi: "练习" },
  { id: "writing", label: "Tập viết", hanzi: "写汉字" },
  { id: "quiz", label: "Kiểm tra", hanzi: "" },
] as const;
export type LessonSectionId = (typeof lessonSections)[number]["id"];
export type DraftStage = "extracted" | "source-reviewed" | "audio-reviewed" | "accepted";
export type AudioBinding = {
  id: string;
  sourceSha256: string;
  start: number;
  end: number;
  transcript: string;
  review: "candidate" | "verified";
};
export type LessonCoverage = {
  key: string;
  pdfStart: number;
  pdfEnd: number;
  sections: readonly LessonSectionId[];
  stage: DraftStage;
};
export function sectionLabel(id: LessonSectionId) {
  return lessonSections.find((s) => s.id === id)!.label;
}
export function isValidAudioBinding(a: AudioBinding, duration: number) {
  return (
    /^[a-z0-9-]+$/.test(a.id) &&
    /^[a-f0-9]{64}$/.test(a.sourceSha256) &&
    Number.isFinite(a.start) &&
    Number.isFinite(a.end) &&
    a.start >= 0 &&
    a.end > a.start &&
    a.end <= duration &&
    a.transcript.trim().length > 0
  );
}
export const existingLessonCoverage: readonly LessonCoverage[] = [
  {
    key: "hanyu/v1/l1",
    pdfStart: 19,
    pdfEnd: 30,
    sections: ["reading", "vocabulary", "phonetics", "exercises", "writing", "quiz"],
    stage: "extracted",
  },
  {
    key: "hanyu/v1/l2",
    pdfStart: 31,
    pdfEnd: 36,
    sections: ["reading", "vocabulary", "phonetics", "notes", "exercises", "writing", "quiz"],
    stage: "extracted",
  },
];
// Technical tests alone do not mark a lesson accepted. Audio and source
// review are explicit gates; no generated draft is promoted automatically.
