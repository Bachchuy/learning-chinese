"use client";

import { useCallback, useEffect, useState } from "react";
import {
  getSentenceExercisesAction,
  type SentenceExercise,
  type SentenceToken,
} from "@/server/actions/practice";
import { isSentenceCorrect } from "@/core/practice/sentence";

export type SentenceBuilderStatus = "idle" | "correct" | "wrong";

export function useSentencePractice() {
  const [exercises, setExercises] = useState<SentenceExercise[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedTokens, setSelectedTokens] = useState<SentenceToken[]>([]);
  const [availableTokens, setAvailableTokens] = useState<SentenceToken[]>([]);
  const [status, setStatus] = useState<SentenceBuilderStatus>("idle");
  const [score, setScore] = useState(0);
  const [isCompleted, setIsCompleted] = useState(false);
  const [showHint, setShowHint] = useState(false);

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
    setShowHint(false);

    try {
      const res = await getSentenceExercisesAction(10, 1);
      if (res.success && res.exercises && res.exercises.length > 0) {
        setExercises(res.exercises);
        setAvailableTokens([...res.exercises[0].tokens]);
        setSelectedTokens([]);
      }
    } catch (err) {
      console.error("Lỗi khi tải bài tập câu:", err);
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

  const handleSelectToken = (token: SentenceToken) => {
    if (status === "correct") return;
    handleSpeak(token.text);
    setAvailableTokens((prev) => prev.filter((t) => t.id !== token.id));
    setSelectedTokens((prev) => [...prev, token]);
    if (status === "wrong") setStatus("idle");
  };

  const handleDeselectToken = (token: SentenceToken) => {
    if (status === "correct") return;
    handleSpeak(token.text);
    setSelectedTokens((prev) => prev.filter((t) => t.id !== token.id));
    setAvailableTokens((prev) => [...prev, token]);
    if (status === "wrong") setStatus("idle");
  };

  const handleResetCurrent = () => {
    if (!currentExercise || status === "correct") return;
    setSelectedTokens([]);
    setAvailableTokens([...currentExercise.tokens]);
    setStatus("idle");
  };

  const handleUndo = () => {
    if (selectedTokens.length === 0 || status === "correct") return;
    const last = selectedTokens[selectedTokens.length - 1];
    setSelectedTokens((prev) => prev.slice(0, prev.length - 1));
    setAvailableTokens((prev) => [...prev, last]);
    if (status === "wrong") setStatus("idle");
  };

  const handleCheckAnswer = () => {
    if (!currentExercise || selectedTokens.length === 0) return;

    if (isSentenceCorrect(selectedTokens, currentExercise.targetClean)) {
      setStatus("correct");
      setScore((prev) => prev + 1);
      handleSpeak(currentExercise.targetHanzi);
    } else {
      setStatus("wrong");
    }
  };

  const handleNextQuestion = () => {
    if (currentIndex + 1 < exercises.length) {
      const nextIdx = currentIndex + 1;
      setCurrentIndex(nextIdx);
      setSelectedTokens([]);
      setAvailableTokens([...exercises[nextIdx].tokens]);
      setStatus("idle");
      setShowHint(false);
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

      if (e.key === "Enter") {
        e.preventDefault();
        if (status === "correct" || status === "wrong") {
          handleNextQuestion();
        } else if (selectedTokens.length > 0) {
          handleCheckAnswer();
        }
      } else if (e.key === "Backspace" && status === "idle") {
        handleUndo();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  });

  return {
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
  };
}
