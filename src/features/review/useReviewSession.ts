"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  getReviewQueueAction,
  submitReviewGradeAction,
} from "@/server/actions/reviews";
import type { DbCardState } from "@/core/fsrs";
import {
  DAILY_LIMIT_STORAGE_KEY,
  DEFAULT_DAILY_LIMIT,
} from "@/components/DailyTargetModal";

export interface ReviewWordItem {
  id: number;
  hanzi: string;
  traditional?: string | null;
  pinyin: string;
  pinyinClean: string;
  hanviet: string;
  meaningVi: string;
  meaningEn?: string | null;
  partsOfSpeech?: string | null;
  hskLevel: number;
  exampleHanzi?: string | null;
  examplePinyin?: string | null;
  exampleVi?: string | null;
}

export interface ReviewQueueCardItem {
  word: ReviewWordItem;
  cardState: DbCardState | null;
}

export function useReviewSession(deckIdFromUrl?: string) {
  const [deckName, setDeckName] = useState("HSK 2.0 Cấp độ 1");
  const [queue, setQueue] = useState<ReviewQueueCardItem[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isRevealed, setIsRevealed] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const pending = useRef<{ wordId: number; grade: number; requestId: string } | null>(null);
  const inFlight = useRef(false);
  const [reviewedCount, setReviewedCount] = useState(0);
  const [initialTotal, setInitialTotal] = useState(0);
  const [totalWordsInDeck, setTotalWordsInDeck] = useState<number | null>(null);
  const [todayNewCount, setTodayNewCount] = useState(0);
  const [reviewedWordIds, setReviewedWordIds] = useState<Set<number>>(new Set());
  const [hasMoreNewWords, setHasMoreNewWords] = useState(false);
  const [isTargetModalOpen, setIsTargetModalOpen] = useState(false);
  const [isAddingMore, setIsAddingMore] = useState(false);
  const [isWritingActive, setIsWritingActive] = useState(false);
  const [dailyLimit, setDailyLimit] = useState<number>(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem(DAILY_LIMIT_STORAGE_KEY);
      if (saved) {
        const parsed = parseInt(saved, 10);
        if (!isNaN(parsed) && parsed > 0) return parsed;
      }
    }
    return DEFAULT_DAILY_LIMIT;
  });

  useEffect(() => {
    let ignore = false;
    pending.current = null;

    getReviewQueueAction(deckIdFromUrl, {
      dailyNewLimit: dailyLimit,
    })
      .then((res) => {
        if (!ignore && res.success && res.queue) {
          setError(null);
          setDeckName(res.deckName || "HSK 2.0 Cấp độ 1");
          setQueue(res.queue as ReviewQueueCardItem[]);
          setInitialTotal(res.queue.length);
          setCurrentIndex(0);
          setIsRevealed(false);
          setIsWritingActive(false);
          setTodayNewCount(res.todayNewCount ?? 0);
          setHasMoreNewWords(res.hasMoreNewWords ?? false);
          setTotalWordsInDeck(res.totalWordsInDeck ?? 0);
        } else if (!ignore) setError(res.error || "Không thể tải hàng đợi");
      })
      .catch((err) => {
        if (!ignore) {
          console.error("Lỗi khi tải hàng đợi ôn tập:", err);
          setError("Không thể tải hàng đợi");
        }
      })
      .finally(() => {
        if (!ignore) setIsLoading(false);
      });

    return () => {
      ignore = true;
    };
  }, [deckIdFromUrl, dailyLimit]);

  const currentItem = queue[currentIndex];

  const handleSpeak = useCallback((text: string) => {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = "zh-CN";
      utterance.rate = 0.85;
      window.speechSynthesis.speak(utterance);
    }
  }, []);

  const handleGrade = useCallback(
    async (grade: 1 | 2 | 3 | 4) => {
      if (!currentItem || isSubmitting || inFlight.current) return;
      inFlight.current = true;

      setIsSubmitting(true);
      const wordId = currentItem.word.id;
      const isNew = !currentItem.cardState || currentItem.cardState.state === 0;

      try {
        if (!pending.current || pending.current.wordId !== wordId) {
          pending.current = { wordId, grade, requestId: crypto.randomUUID() };
        }
        const result = await submitReviewGradeAction({
          ...pending.current,
          deckId: deckIdFromUrl,
        });
        if (!result.success || !result.cardState) {
          setError(result.error || "Không thể lưu kết quả. Hãy thử lại.");
          return;
        }
        const savedGrade = pending.current.grade;
        pending.current = null;
        setError(null);
        setReviewedCount((prev) => prev + 1);

        setReviewedWordIds((prev) => {
          if (!prev.has(wordId)) {
            const next = new Set(prev);
            next.add(wordId);
            if (isNew) {
              setTodayNewCount((c) => c + 1);
            }
            return next;
          }
          return prev;
        });

        if (savedGrade === 1) {
          setQueue((prevQueue) => [...prevQueue, { ...currentItem, cardState: result.cardState! }]);
        }

        setIsRevealed(false);
        setIsWritingActive(false);
        setCurrentIndex((prev) => prev + 1);
      } catch (err) {
        console.error("Lỗi chấm điểm:", err);
        setError("Không thể lưu kết quả. Hãy thử lại.");
      } finally {
        inFlight.current = false;
        setIsSubmitting(false);
      }
    },
    [currentItem, isSubmitting, deckIdFromUrl]
  );

  const handleLearnMore = async () => {
    setIsAddingMore(true);
    try {
      const res = await getReviewQueueAction(deckIdFromUrl, {
        dailyNewLimit: dailyLimit,
        extraNewCards: 5,
      });

      if (res.success && res.queue && res.queue.length > 0) {
        setQueue(res.queue as ReviewQueueCardItem[]);
        setInitialTotal(res.queue.length);
        setCurrentIndex(0);
        setIsRevealed(false);
        setIsWritingActive(false);
        setHasMoreNewWords(res.hasMoreNewWords ?? false);
      }
    } catch (err) {
      console.error("Lỗi khi nạp thêm từ mới:", err);
    } finally {
      setIsAddingMore(false);
    }
  };

  const handleSaveTarget = (newLimit: number) => {
    setDailyLimit(newLimit);
    setIsLoading(true);
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (isWritingActive || isTargetModalOpen) return;
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return;
      }

      if (e.code === "Space") {
        e.preventDefault();
        if (!isRevealed) {
          setIsRevealed(true);
          if (currentItem) handleSpeak(currentItem.word.hanzi);
        }
      } else if (e.key === "r" || e.key === "R") {
        e.preventDefault();
        if (currentItem) handleSpeak(currentItem.word.hanzi);
      } else if (isRevealed && !isSubmitting) {
        if (e.key === "1") handleGrade(1);
        if (e.key === "2") handleGrade(2);
        if (e.key === "3") handleGrade(3);
        if (e.key === "4") handleGrade(4);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isRevealed, isSubmitting, currentItem, handleGrade, handleSpeak, isWritingActive, isTargetModalOpen]);

  return {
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
  };
}
