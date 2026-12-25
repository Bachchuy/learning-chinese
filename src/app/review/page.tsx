"use client";

import React, { Suspense, useMemo } from "react";
import { useSearchParams } from "next/navigation";
import { DailyTargetModal } from "@/components/DailyTargetModal";
import {
  isNewReviewCard,
  reviewIntervalLabels,
  reviewProgressPercent,
} from "@/core/review-session";
import {
  ReviewCompletedState,
  ReviewEmptyDeckState,
  ReviewErrorState,
  ReviewLoadingState,
} from "@/features/review/ReviewStates";
import {
  ReviewFlashcard,
  ReviewGradeBar,
  ReviewHeader,
} from "@/features/review/ReviewCardParts";
import { useReviewSession } from "@/features/review/useReviewSession";

function ReviewSessionContent() {
  const searchParams = useSearchParams();
  const deckIdFromUrl = searchParams.get("deckId") || undefined;
  const {
    deckName,
    queue,
    currentIndex,
    currentItem,
    isRevealed,
    setIsRevealed,
    isLoading,
    isSubmitting,
    error,
    reviewedCount,
    initialTotal,
    totalWordsInDeck,
    todayNewCount,
    reviewedWordIds,
    hasMoreNewWords,
    isTargetModalOpen,
    setIsTargetModalOpen,
    isAddingMore,
    isWritingActive,
    setIsWritingActive,
    dailyLimit,
    handleSpeak,
    handleGrade,
    handleLearnMore,
    handleSaveTarget,
  } = useReviewSession(deckIdFromUrl);

  const nextIntervals = useMemo(
    () => (currentItem ? reviewIntervalLabels(currentItem.cardState) : null),
    [currentItem]
  );

  if (isLoading) {
    return <ReviewLoadingState />;
  }

  if (error && !currentItem) {
    return <ReviewErrorState error={error} />;
  }

  if (totalWordsInDeck === 0) {
    return <ReviewEmptyDeckState deckName={deckName} />;
  }

  if (!currentItem || currentIndex >= queue.length) {
    return (
      <ReviewCompletedState
        deckName={deckName}
        reviewedWordCount={reviewedWordIds.size}
        reviewedCount={reviewedCount}
        initialTotal={initialTotal}
        todayNewCount={todayNewCount}
        dailyLimit={dailyLimit}
        hasMoreNewWords={hasMoreNewWords}
        isAddingMore={isAddingMore}
        isTargetModalOpen={isTargetModalOpen}
        onOpenTargetModal={() => setIsTargetModalOpen(true)}
        onCloseTargetModal={() => setIsTargetModalOpen(false)}
        onLearnMore={handleLearnMore}
        onSaveTarget={handleSaveTarget}
      />
    );
  }

  const progressPercent = reviewProgressPercent(currentIndex, initialTotal, queue.length);
  const isCurrentNew = isNewReviewCard(currentItem.cardState);

  return (
    <div className="max-w-2xl mx-auto space-y-6 pb-12">
      {error && (
        <p role="alert" className="text-red-700">
          {error} Hãy thử lại để xác nhận kết quả.
        </p>
      )}

      <ReviewHeader
        deckName={deckName}
        currentIndex={currentIndex}
        total={queue.length}
        progressPercent={progressPercent}
        dailyLimit={dailyLimit}
        todayNewCount={todayNewCount}
        isCurrentNew={isCurrentNew}
        onOpenTargetModal={() => setIsTargetModalOpen(true)}
      />

      <ReviewFlashcard
        item={currentItem}
        isRevealed={isRevealed}
        isWritingActive={isWritingActive}
        onToggleWriting={() => setIsWritingActive((prev) => !prev)}
        onSpeak={handleSpeak}
      />

      <ReviewGradeBar
        isRevealed={isRevealed}
        isSubmitting={isSubmitting}
        intervals={nextIntervals}
        onReveal={() => {
          setIsRevealed(true);
          handleSpeak(currentItem.word.hanzi);
        }}
        onGrade={handleGrade}
      />

      <DailyTargetModal
        isOpen={isTargetModalOpen}
        onClose={() => setIsTargetModalOpen(false)}
        currentLimit={dailyLimit}
        onSave={handleSaveTarget}
      />
    </div>
  );
}

export default function ReviewPage() {
  return (
    <Suspense fallback={<ReviewLoadingState />}>
      <ReviewSessionContent />
    </Suspense>
  );
}
