import type { SignalQuality } from "./pitch-analysis";

// Signal-quality guidance only. Never classify pronunciation or score a take.
export function recordingReview(q: SignalQuality): {
  ready: boolean;
  message: string;
  scoringAllowed: false;
} {
  const message =
    q.issues.includes("invalid") ||
    !Number.isFinite(q.duration) ||
    q.duration > 8 ||
    q.duration <= 0
      ? "Bản thu không hợp lệ. Hãy thu lại."
      : q.issues.includes("short")
        ? "Bản thu quá ngắn. Hãy đọc hết câu rồi dừng."
        : q.issues.includes("clipped")
          ? "Tín hiệu có dấu hiệu vỡ âm. Lùi xa micro hoặc giảm âm lượng rồi thu lại."
          : q.issues.includes("quiet")
            ? "Tín hiệu quá nhỏ. Đọc gần micro hơn ở nơi yên tĩnh."
            : "Tín hiệu đủ để thử quan sát. Chưa xác định phát âm đúng hay sai.";
  return {
    ready:
      q.issues.length === 0 && Number.isFinite(q.duration) && q.duration > 0 && q.duration <= 8,
    message,
    scoringAllowed: false,
  };
}
