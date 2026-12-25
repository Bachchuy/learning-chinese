import { lessonTwoReading } from "./lesson-two";
export const dialogue = lessonTwoReading.map(([role, hanzi, pinyin, meaning], index) => ({
  id: "line-" + index,
  role,
  hanzi,
  pinyin,
  meaning,
  index,
}));
export type Role = "A" | "B";
export type SpeakingEvent = {
  id: string;
  line: string;
  role: Role;
  kind: "self-review" | "content-match" | "content-different" | "skipped";
  hint: boolean;
  at: number;
};
export function nextTurn(current: number) {
  return Math.min(Math.max(0, current) + 1, dialogue.length);
}
export function compareTranscript(value: string, target: string) {
  const normalize = (s: string) => s.normalize("NFKC").replace(/[\s\p{P}]/gu, "");
  const a = normalize(value),
    b = normalize(target);
  return a.length && b.length ? (a === b ? "match" : "different") : "unavailable";
}
export const toneWords = [
  { hanzi: "八", pinyin: "bā", tone: 1, clip: "v-ba", meaning: "Tám" },
  { hanzi: "白", pinyin: "bái", tone: 2, clip: "v-bai", meaning: "Trắng" },
  { hanzi: "马", pinyin: "mǎ", tone: 3, clip: "v-ma", meaning: "Ngựa" },
  { hanzi: "大", pinyin: "dà", tone: 4, clip: "v-da", meaning: "Lớn" },
] as const;
export {
  estimatePitch,
  relativePitch,
  signalQuality,
  type PitchTrace,
  type PitchPoint,
} from "./pitch-analysis";
