"use client";

import { ArrowRight, Loader2 } from "lucide-react";
import {
  ListeningAnswerList,
  ListeningExplanation,
} from "@/features/practice/listening/ListeningAnswerList";
import { ListeningPlayerCard } from "@/features/practice/listening/ListeningPlayerCard";
import { ListeningSummary } from "@/features/practice/listening/ListeningSummary";
import { useListeningPractice } from "@/features/practice/listening/useListeningPractice";

export default function ListeningPracticePage() {
  const {
    exercises,
    currentIndex,
    currentExercise,
    selectedOptionId,
    status,
    score,
    isLoading,
    isCompleted,
    playbackSpeed,
    isPlaying,
    setPlaybackSpeed,
    loadExercises,
    handleSpeak,
    handleSelectOption,
    handleCheck,
    handleNext,
  } = useListeningPractice();

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] gap-3">
        <Loader2 className="w-8 h-8 text-[#1D4ED8] animate-spin" />
        <p className="text-[14px] text-[#64748B]">Đang chuẩn bị bài tập luyện nghe...</p>
      </div>
    );
  }

  if (isCompleted) {
    return (
      <ListeningSummary
        score={score}
        total={exercises.length}
        onRestart={loadExercises}
      />
    );
  }

  if (!currentExercise) return null;

  return (
    <div className="max-w-2xl mx-auto space-y-6 pb-12 animate-in fade-in duration-150">
      <ListeningPlayerCard
        exercise={currentExercise}
        currentIndex={currentIndex}
        total={exercises.length}
        score={score}
        playbackSpeed={playbackSpeed}
        isPlaying={isPlaying}
        onToggleSpeed={() => setPlaybackSpeed((prev) => (prev === 1.0 ? 0.75 : 1.0))}
        onSpeak={handleSpeak}
      />

      <ListeningAnswerList
        exercise={currentExercise}
        selectedOptionId={selectedOptionId}
        status={status}
        onSelectOption={handleSelectOption}
      />

      <ListeningExplanation
        exercise={currentExercise}
        status={status}
        playbackSpeed={playbackSpeed}
        onSpeak={handleSpeak}
      />

      <div className="pt-2">
        {status === "idle" ? (
          <button
            onClick={handleCheck}
            disabled={selectedOptionId === null}
            className={`w-full py-4 rounded-2xl font-bold text-[15px] flex items-center justify-center gap-2 transition-all shadow-sm ${
              selectedOptionId !== null
                ? "bg-[#1D4ED8] hover:bg-[#1E40AF] text-white cursor-pointer"
                : "bg-[#E2E8F0] text-[#94A3B8] cursor-not-allowed"
            }`}
          >
            <span>Kiểm tra đáp án</span>
            <span className="text-[12px] opacity-75 font-normal">(hoặc phím Enter)</span>
          </button>
        ) : (
          <button
            onClick={handleNext}
            className="w-full py-4 rounded-2xl bg-[#1D4ED8] hover:bg-[#1E40AF] text-white font-bold text-[15px] flex items-center justify-center gap-2 shadow-sm transition-all cursor-pointer"
          >
            <span>
              {currentIndex + 1 < exercises.length
                ? "Câu tiếp theo"
                : "Xem kết quả bài luyện nghe"}
            </span>
            <ArrowRight className="w-5 h-5" />
          </button>
        )}
      </div>
    </div>
  );
}
