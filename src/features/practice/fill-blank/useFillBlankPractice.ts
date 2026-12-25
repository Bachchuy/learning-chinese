"use client";

import { useCallback, useEffect, useState } from "react";
import {
  getFillBlankExercisesAction,
  type FillBlankExercise,
} from "@/server/actions/practice";
import { evaluateFillBlankAnswer } from "@/core/practice/fill-blank";

export type FillBlankStatus = "idle" | "correct" | "wrong";

export function useFillBlankPractice() {
  const [exercises, setExercises] = useState<FillBlankExercise[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedOptionId, setSelectedOptionId] = useState<number | null>(null);
  const [status, setStatus] = useState<FillBlankStatus>("idle");
  const [score, setScore] = useState(0);
  const [isCompleted, setIsCompleted] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const [showMeaningHint, setShowMeaningHint] = useState(false);

  const handleSpeak = useCallback((text: string) => {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = "zh-CN";
      utterance.rate = 0.85;
      window.speechSynthesis.speak(utterance);
    }
  }, []);

  const loadExercises = useCallback(async () => {
    setIsLoading(true);
    setIsCompleted(false);
    setCurrentIndex(0);
    setScore(0);
    setStatus("idle");
    setSelectedOptionId(null);
    setShowHint(false);
    setShowMeaningHint(false);

    try {
      const res = await getFillBlankExercisesAction(10, 1);
      if (res.success && res.exercises && res.exercises.length > 0) {
        setExercises(res.exercises);
      }
    } catch (err) {
      console.error("Lỗi khi tải bài tập điền từ:", err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadExercises();
    }, 0);
    return () => clearTimeout(timer);
  }, [loadExercises]);

  const currentExercise = exercises[currentIndex];
  const selectedOption = currentExercise?.options.find((o) => o.id === selectedOptionId);

  const handleSelectOption = (optId: number) => {
    if (status !== "idle") return;
    setSelectedOptionId(optId);
  };

  const handleCheck = () => {
    if (!currentExercise || selectedOptionId === null || status !== "idle") return;
    const next = evaluateFillBlankAnswer(currentExercise.correctOptionId, selectedOptionId);
    if (next === "correct") {
      setStatus("correct");
      setScore((prev) => prev + 1);
      handleSpeak(currentExercise.fullSentence);
    } else {
      setStatus("wrong");
    }
  };

  const handleNext = () => {
    if (currentIndex + 1 < exercises.length) {
      setCurrentIndex((prev) => prev + 1);
      setSelectedOptionId(null);
      setStatus("idle");
      setShowHint(false);
      setShowMeaningHint(false);
    } else {
      setIsCompleted(true);
    }
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      ) {
        return;
      }

      if (currentExercise && status === "idle") {
        if (e.key === "1" && currentExercise.options[0]) {
          handleSelectOption(currentExercise.options[0].id);
        } else if (e.key === "2" && currentExercise.options[1]) {
          handleSelectOption(currentExercise.options[1].id);
        } else if (e.key === "3" && currentExercise.options[2]) {
          handleSelectOption(currentExercise.options[2].id);
        } else if (e.key === "4" && currentExercise.options[3]) {
          handleSelectOption(currentExercise.options[3].id);
        }
      }

      if (e.key === "Enter") {
        e.preventDefault();
        if (status === "idle" && selectedOptionId !== null) {
          handleCheck();
        } else if (status === "correct" || status === "wrong") {
          handleNext();
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  });

  return {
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
  };
}
