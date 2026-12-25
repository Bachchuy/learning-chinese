"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  getListeningExercisesAction,
  type ListeningExercise,
} from "@/server/actions/practice";
import { evaluateListeningAnswer } from "@/core/practice/listening";

export type ListeningStatus = "idle" | "correct" | "wrong";

export function useListeningPractice() {
  const [exercises, setExercises] = useState<ListeningExercise[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedOptionId, setSelectedOptionId] = useState<number | null>(null);
  const [status, setStatus] = useState<ListeningStatus>("idle");
  const [score, setScore] = useState(0);
  const [isCompleted, setIsCompleted] = useState(false);
  const [playbackSpeed, setPlaybackSpeed] = useState<0.75 | 1.0>(1.0);
  const [isPlaying, setIsPlaying] = useState(false);

  const currentExercise = exercises[currentIndex];

  const handleSpeak = useCallback(
    (text: string, rate: number = playbackSpeed) => {
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.lang = "zh-CN";
        utterance.rate = rate;

        utterance.onstart = () => setIsPlaying(true);
        utterance.onend = () => setIsPlaying(false);
        utterance.onerror = () => setIsPlaying(false);

        window.speechSynthesis.speak(utterance);
      }
    },
    [playbackSpeed]
  );

  const hasSpokenRef = useRef<number | null>(null);
  useEffect(() => {
    if (currentExercise && hasSpokenRef.current !== currentExercise.id) {
      hasSpokenRef.current = currentExercise.id;
      const timer = setTimeout(() => {
        handleSpeak(currentExercise.targetWord.hanzi, playbackSpeed);
      }, 300);
      return () => clearTimeout(timer);
    }
  }, [currentExercise, handleSpeak, playbackSpeed]);

  const loadExercises = useCallback(async () => {
    setIsLoading(true);
    setIsCompleted(false);
    setCurrentIndex(0);
    setScore(0);
    setStatus("idle");
    setSelectedOptionId(null);
    hasSpokenRef.current = null;

    try {
      const res = await getListeningExercisesAction(10, 1);
      if (res.success && res.exercises && res.exercises.length > 0) {
        setExercises(res.exercises);
      }
    } catch (err) {
      console.error("Lỗi khi tải bài tập luyện nghe:", err);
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

  const handleSelectOption = (optId: number) => {
    if (status !== "idle") return;
    setSelectedOptionId(optId);
  };

  const handleCheck = () => {
    if (!currentExercise || selectedOptionId === null || status !== "idle") return;

    const next = evaluateListeningAnswer(currentExercise.targetWord.id, selectedOptionId);
    if (next === "correct") {
      setStatus("correct");
      setScore((prev) => prev + 1);
    } else {
      setStatus("wrong");
    }

    handleSpeak(currentExercise.targetWord.hanzi, playbackSpeed);
  };

  const handleNext = () => {
    if (currentIndex + 1 < exercises.length) {
      setCurrentIndex((prev) => prev + 1);
      setSelectedOptionId(null);
      setStatus("idle");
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

      if ((e.code === "Space" || e.key.toLowerCase() === "r") && currentExercise) {
        e.preventDefault();
        handleSpeak(currentExercise.targetWord.hanzi, playbackSpeed);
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
  };
}
