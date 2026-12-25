"use client";

import { Loader2 } from "lucide-react";
import { SentenceFeedback, SentenceActionBar } from "@/features/practice/sentence/SentenceFeedback";
import {
  SentenceBuilderBoard,
  SentencePromptCard,
} from "@/features/practice/sentence/SentenceBuilderBoard";
import { SentenceSummary } from "@/features/practice/sentence/SentenceSummary";
import { useSentencePractice } from "@/features/practice/sentence/useSentencePractice";

export default function SentenceReorderingPage() {
  const {
    exercises,
    currentIndex,
    currentExercise,
    selectedTokens,
    availableTokens,
    status,
    score,
    isLoading,
    isCompleted,
    showHint,
    setShowHint,
    loadExercises,
    handleSpeak,
    handleSelectToken,
    handleDeselectToken,
    handleResetCurrent,
    handleUndo,
    handleCheckAnswer,
    handleNextQuestion,
  } = useSentencePractice();

  if (isLoading) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center space-y-4">
        <Loader2 className="w-8 h-8 text-[#1D4ED8] animate-spin" />
        <p className="text-[14px] text-[#64748B]">Đang chuẩn bị bộ câu đố HSK 1...</p>
      </div>
    );
  }

  if (isCompleted) {
    return (
      <SentenceSummary
        score={score}
        total={exercises.length}
        onRestart={loadExercises}
      />
    );
  }

  if (!currentExercise) return null;

  return (
    <div className="max-w-2xl mx-auto space-y-6 pb-12 animate-in fade-in duration-200">
      <SentencePromptCard
        exercise={currentExercise}
        currentIndex={currentIndex}
        total={exercises.length}
        score={score}
        showHint={showHint}
        onToggleHint={() => setShowHint(!showHint)}
        onSpeak={handleSpeak}
      />

      <SentenceBuilderBoard
        selectedTokens={selectedTokens}
        availableTokens={availableTokens}
        status={status}
        onDeselectToken={handleDeselectToken}
        onSelectToken={handleSelectToken}
        onReset={handleResetCurrent}
        onUndo={handleUndo}
      />

      <SentenceFeedback exercise={currentExercise} status={status} />

      <SentenceActionBar
        status={status}
        currentIndex={currentIndex}
        total={exercises.length}
        canCheck={selectedTokens.length > 0}
        onCheck={handleCheckAnswer}
        onNext={handleNextQuestion}
      />
    </div>
  );
}
