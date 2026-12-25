export type ListeningGrade = "idle" | "correct" | "wrong";

export function evaluateListeningAnswer(
  targetWordId: number,
  selectedOptionId: number | null
): ListeningGrade {
  if (selectedOptionId === null) return "idle";
  return selectedOptionId === targetWordId ? "correct" : "wrong";
}

export function listeningAccuracy(score: number, total: number): number {
  return total > 0 ? Math.round((score / total) * 100) : 0;
}
