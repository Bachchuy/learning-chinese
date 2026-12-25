export type FillBlankGrade = "idle" | "correct" | "wrong";

export function evaluateFillBlankAnswer(
  correctOptionId: number,
  selectedOptionId: number | null
): FillBlankGrade {
  if (selectedOptionId === null) return "idle";
  return selectedOptionId === correctOptionId ? "correct" : "wrong";
}

export function fillBlankFeedback(score: number, total: number): string {
  const percent = total > 0 ? Math.round((score / total) * 100) : 0;
  if (percent === 100) {
    return "Tuyệt đối chính xác! Trực giác từ vựng và ngữ cảnh của bạn xuất sắc! 🌟";
  }
  if (percent >= 70) {
    return "Rất tốt! Bạn nắm rất vững cách dùng từ trong câu tiếng Trung! 👏";
  }
  return "Hãy luyện tập thêm để làm quen với ngữ cảnh từ vựng HSK 1 nhé! 💪";
}
