export const phases = [
  ["perceive", "Tiếp nhận", "感知", "#EEF6FF", "#1D4ED8"],
  ["understand", "Phân tích", "理解", "#F2E8FF", "#7E22CE"],
  ["practice", "Luyện tập", "操练", "#FFF4E6", "#B45309"],
  ["retrieve", "Truy hồi", "提取", "#ECFFFF", "#0E7490"],
  ["apply", "Vận dụng", "运用", "#ECFDF5", "#15803D"],
  ["feedback", "Phản hồi", "反馈", "#FBE7F3", "#BE185D"],
  ["review", "Củng cố", "复习", "#F1F5F9", "#475569"],
] as const;
export type Phase = (typeof phases)[number][0];
export const tasks = [
  ["reading", "perceive", "Nghe và đọc"],
  ["analysis", "understand", "Phân biệt hình–âm–nghĩa"],
  ["pinyin", "practice", "Nhập Pinyin"],
  ["typing", "practice", "Chọn chữ Hán"],
  ["handwriting", "retrieve", "Viết từ trí nhớ"],
  ["speaking", "apply", "Thu âm và nghe lại"],
  ["sentence", "apply", "Tạo câu"],
  ["reflection", "feedback", "Nhìn lại"],
  ["review", "review", "Ôn lại"],
] as const;
export type Task = (typeof tasks)[number][0];
export type Outcome = "independent" | "assisted" | "retry" | "self-review";
export type Attempt = { id: string; task: Task; outcome: Outcome; at: number };
export function evidence(attempts: readonly Attempt[]) {
  return tasks.map(([id, phase, label]) => {
    const a = attempts.filter((x) => x.task === id);
    return {
      id,
      phase,
      label,
      latest: a.at(-1)?.outcome ?? null,
      independent: a.some((x) => x.outcome === "independent"),
    };
  });
}
export function recommend(attempts: readonly Attempt[]) {
  const rows = evidence(attempts);
  return (
    rows.find((r) => r.latest === "retry") ??
    rows.find((r) => !r.latest) ??
    rows.find((r) => r.latest === "assisted" && !r.independent && r.id !== "analysis") ??
    rows[rows.length - 1]
  );
}
// Pilot: single syllable. Tone must match; accept marked vowels or tone numbers.
export function normalizePinyin(value: string) {
  const s = value.trim().toLowerCase().replace(/u:/g, "ü").replace(/v/g, "ü").normalize("NFD");
  const marks: Record<string, string> = {
    "\u0304": "1",
    "\u0301": "2",
    "\u030c": "3",
    "\u0300": "4",
  };
  let letters = "",
    tone = "",
    digit = "";
  for (const c of s) {
    if (/[a-z]/.test(c)) {
      if (digit) return null;
      letters += c;
    } else if (c === "\u0308") {
      if (!letters.endsWith("u") || digit) return null;
      letters = letters.slice(0, -1) + "ü";
    } else if (marks[c]) {
      if (tone || digit || !letters) return null;
      tone = marks[c];
    } else if (/[0-5]/.test(c)) {
      if (digit || tone || !letters) return null;
      digit = c === "0" ? "5" : c;
    } else return null;
  }
  return letters ? letters + (tone || digit || "5") : null;
}
export function matchesPinyin(value: string, target: string) {
  const a = normalizePinyin(value);
  return a !== null && a === normalizePinyin(target);
}
export function matchesSentence(value: string, target: string) {
  const norm = (s: string) => s.normalize("NFC").replace(/[\s，。！？、,.!?]/g, "");
  return !!norm(value) && norm(value) === norm(target);
}
