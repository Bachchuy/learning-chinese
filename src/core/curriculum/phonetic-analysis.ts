import type { PitchTrace } from "./pitch-analysis";
import type { Interval } from "./alignment-candidate";
export type Tone = 1 | 2 | 3 | 4 | 5;
export type Syllable = {
  hanzi: string;
  pinyin: string;
  initial: string;
  final: string;
  lexical: Tone;
  surface: Tone;
  note: string;
};
type Entry = readonly [string, string, string, string, Tone, Tone, string];
// Curated targets, not a general Pinyin parser or acoustic phoneme recognizer.
// Initial/final notation follows Hanyu Pinyin; y/w are orthographic devices.
const E: Record<string, readonly Entry[]> = {
  你忙吗: [
    ["你", "nǐ", "n", "i", 3, 3, "Thanh 3 trước thanh 2 thường thấp, không bắt buộc lên cuối."],
    ["忙", "máng", "m", "ang", 2, 2, "Thanh 2 thường đi lên."],
    ["吗", "ma", "m", "a", 5, 5, "Thanh nhẹ phụ thuộc âm tiết trước, không có đường F0 cố định."],
  ],
  很忙: [
    ["很", "hěn", "h", "en", 3, 3, "Thanh 3 trước thanh 2 thường thấp."],
    ["忙", "máng", "m", "ang", 2, 2, "Thanh 2 thường đi lên."],
  ],
  汉语难吗: [
    ["汉", "hàn", "h", "an", 4, 4, "Thanh 4 thường đi xuống."],
    ["语", "yǔ", "", "ü", 3, 3, "y là quy ước chính tả; thanh 3 trước thanh 2 thường thấp."],
    ["难", "nán", "n", "an", 2, 2, "Thanh 2 thường đi lên."],
    ["吗", "ma", "m", "a", 5, 5, "Thanh nhẹ, cao độ phụ thuộc ngữ cảnh."],
  ],
  不太难: [
    ["不", "bù", "b", "u", 4, 2, "不 trước thanh 4 đọc gần thanh 2 (bú)."],
    ["太", "tài", "t", "ai", 4, 4, "Thanh 4 thường đi xuống."],
    ["难", "nán", "n", "an", 2, 2, "Thanh 2 thường đi lên."],
  ],
  你好: [
    ["你", "nǐ", "n", "i", 3, 2, "Trong cụm hai thanh 3 này, âm đầu biến thành thanh gần thanh 2."],
    ["好", "hǎo", "h", "ao", 3, 3, "Thanh 3 cuối cụm có thể thấp hoặc hạ rồi nâng, tùy ngữ điệu."],
  ],
  不是: [
    ["不", "bù", "b", "u", 4, 2, "不 trước thanh 4 đọc bú."],
    ["是", "shì", "sh", "i", 4, 4, "i sau sh biểu thị âm đặc thù, không giống i trong nǐ."],
  ],
  一个: [
    ["一", "yī", "", "i", 1, 2, "一 trước 个 mang thanh 4 thường đọc yí; 个 có thể nhẹ."],
    ["个", "gè", "g", "e", 4, 5, "Trong lượng từ này có thể đọc nhẹ; cũng có cách đọc gè."],
  ],
};
export function phoneticTarget(target: string): Syllable[] | null {
  const key = target.replace(/[\s\p{P}]/gu, "");
  const row = Object.hasOwn(E, key) ? E[key] : undefined;
  return row
    ? row.map(([hanzi, pinyin, initial, final, lexical, surface, note]) => ({
        hanzi,
        pinyin,
        initial,
        final,
        lexical,
        surface,
        note,
      }))
    : null;
}
export type PitchSummary = {
  frames: number;
  voiced: number;
  strong: number;
  medianHz: number | null;
  firstHz: number | null;
  lastHz: number | null;
  deltaSt: number | null;
  status: "insufficient" | "descriptive";
};
function median(x: number[]) {
  const s = [...x].sort((a, b) => a - b);
  return s.length ? s[Math.floor(s.length / 2)] : null;
}
// Summaries are conditional on unverified forced boundaries and periodicity.
// Never classify tone from endpoint slope alone or interpret periodicity as accuracy.
export function summarizeSyllable(trace: PitchTrace, interval: Interval): PitchSummary {
  const empty: PitchSummary = {
    frames: 0,
    voiced: 0,
    strong: 0,
    medianHz: null,
    firstHz: null,
    lastHz: null,
    deltaSt: null,
    status: "insufficient",
  };
  if (
    !Number.isFinite(interval.start) ||
    !Number.isFinite(interval.end) ||
    interval.start < 0 ||
    interval.end <= interval.start ||
    interval.end > trace.duration + 0.001 ||
    trace.quality.issues.length
  )
    return empty;
  const frames = trace.points.filter((p) => p.time >= interval.start && p.time < interval.end);
  const voiced = frames.filter((p) => p.hz !== null && Number.isFinite(p.hz) && p.hz > 0);
  const strong = voiced.filter((p) => p.confidence >= 0.8);
  const out = { ...empty, frames: frames.length, voiced: voiced.length, strong: strong.length };
  if (strong.length < 5 || strong.length / Math.max(1, frames.length) < 0.35) return out;
  const span = interval.end - interval.start;
  const first = strong.filter((p) => p.time < interval.start + span * 0.35).map((p) => p.hz!);
  const last = strong.filter((p) => p.time >= interval.end - span * 0.35).map((p) => p.hz!);
  const a = first.length >= 2 ? median(first) : null,
    b = last.length >= 2 ? median(last) : null;
  return {
    ...out,
    status: "descriptive",
    medianHz: median(strong.map((p) => p.hz!)),
    firstHz: a,
    lastHz: b,
    deltaSt: a && b ? 12 * Math.log2(b / a) : null,
  };
}

// Display the curated contextual reading without overwriting lexical Pinyin.
export function spokenPinyin(s: Syllable): string {
  if (s.lexical === s.surface) return s.pinyin;
  if (s.hanzi === "不" && s.surface === 2) return "bú";
  if (s.hanzi === "你" && s.surface === 2) return "ní";
  if (s.hanzi === "一" && s.surface === 2) return "yí";
  if (s.hanzi === "个" && s.surface === 5) return "ge";
  return s.pinyin;
}
