export type SentenceStatus = "idle" | "correct" | "wrong";

export function sentenceAnswer(
  tokens: ReadonlyArray<{ text: string }>
): string {
  return tokens.map((t) => t.text).join("");
}

export function isSentenceCorrect(
  tokens: ReadonlyArray<{ text: string }>,
  targetClean: string
): boolean {
  return sentenceAnswer(tokens) === targetClean;
}

export function sentenceFeedback(score: number, total: number): string {
  const percent = total > 0 ? Math.round((score / total) * 100) : 0;
  if (percent === 100) {
    return "Xuất sắc tuyệt đối! Bạn nắm trật tự ngữ pháp HSK 1 cực kỳ chuẩn xác! 🌟";
  }
  if (percent >= 70) {
    return "Rất tốt! Phản xạ cấu trúc câu tiếng Trung của bạn rất vững! 👏";
  }
  return "Cố lên! Hãy luyện thêm để quen với trật tự câu tiếng Trung nhé! 💪";
}
