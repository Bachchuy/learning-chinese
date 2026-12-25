import { formatReviewInterval, getNextReviewScheduling, type DbCardState } from "@/core/fsrs";

export type ReviewIntervalLabels = {
  again: string;
  hard: string;
  good: string;
  easy: string;
};

export function reviewIntervalLabels(cardState: DbCardState | null | undefined): ReviewIntervalLabels {
  const scheduling = getNextReviewScheduling(cardState);
  return {
    again: formatReviewInterval(scheduling[1].card.due),
    hard: formatReviewInterval(scheduling[2].card.due),
    good: formatReviewInterval(scheduling[3].card.due),
    easy: formatReviewInterval(scheduling[4].card.due),
  };
}

export function reviewProgressPercent(currentIndex: number, initialTotal: number, queueLength: number): number {
  if (queueLength <= 0) return 0;
  return Math.min(100, Math.round(((currentIndex + 1) / Math.max(initialTotal, queueLength)) * 100));
}

export function isNewReviewCard(cardState: DbCardState | null | undefined): boolean {
  return !cardState || cardState.state === 0;
}
