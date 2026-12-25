"use client";

import { Loader2 } from "lucide-react";
import { FillBlankAnswerPanel } from "@/features/practice/fill-blank/FillBlankAnswerPanel";
import { FillBlankQuestionCard } from "@/features/practice/fill-blank/FillBlankQuestionCard";
import { FillBlankSummary } from "@/features/practice/fill-blank/FillBlankSummary";
import { useFillBlankPractice } from "@/features/practice/fill-blank/useFillBlankPractice";

export default function FillInTheBlankPage() {
  const {
    exercises,
    currentIndex,
    currentExercise,
    selectedOptionId,
    selectedOption,
    status,
    score,
    isLoading,
    isCompleted,
    showHint,
    showMeaningHint,
    setShowHint,
    setShowMeaningHint,
    loadExercises,
    handleSpeak,
    handleSelectOption,
    handleCheck,
    handleNext,
  } = useFillBlankPractice();

  if (isLoading) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center space-y-4">
        <Loader2 className="w-8 h-8 text-[#1D4ED8] animate-spin" />
        <p className="text-[14px] text-[#64748B]">Đang chuẩn bị bộ câu đố điền từ HSK 1...</p>
      </div>
    );
  }

  if (isCompleted) {
    return (
      <FillBlankSummary
        score={score}
        total={exercises.length}
        onRestart={loadExercises}
      />
    );
  }

  if (!currentExercise) return null;

  return (
    <div className="max-w-2xl mx-auto space-y-6 pb-12 animate-in fade-in duration-200">
      <FillBlankQuestionCard
        exercise={currentExercise}
        currentIndex={currentIndex}
        total={exercises.length}
        score={score}
        selectedOption={selectedOption}
        status={status}
        showHint={showHint}
        showMeaningHint={showMeaningHint}
        onToggleHint={() => setShowHint(!showHint)}
        onToggleMeaningHint={() => setShowMeaningHint(!showMeaningHint)}
        onSpeak={handleSpeak}
      />
      <FillBlankAnswerPanel
        exercise={currentExercise}
        currentIndex={currentIndex}
        total={exercises.length}
        selectedOptionId={selectedOptionId}
        status={status}
        onSelectOption={handleSelectOption}
        onCheck={handleCheck}
        onNext={handleNext}
      />
    </div>
  );
}
