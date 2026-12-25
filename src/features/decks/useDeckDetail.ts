"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { getDeckDetails, removeWordFromDeck } from "@/server/actions/decks";
import { getFsrsProgress, type FsrsProgress } from "@/server/actions/progress";
import type { DeckItem, DeckWordItem } from "./types";

export function useDeckDetail(deckId: string) {
  const [deck, setDeck] = useState<DeckItem | null>(null);
  const [words, setWords] = useState<DeckWordItem[]>([]);
  const [searchFilter, setSearchFilter] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [progress, setProgress] = useState<FsrsProgress | null>(null);
  const [wordToDelete, setWordToDelete] = useState<DeckWordItem | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    let ignore = false;
    async function loadData() {
      try {
        const [res, prog] = await Promise.all([
          getDeckDetails(deckId),
          getFsrsProgress(deckId),
        ]);
        if (!ignore && res) {
          setDeck(res.deck as DeckItem);
          setWords(res.words as DeckWordItem[]);
          setProgress(prog);
        }
      } catch (err) {
        if (!ignore) console.error("Lỗi tải chi tiết bộ thẻ:", err);
      } finally {
        if (!ignore) setIsLoading(false);
      }
    }
    loadData();
    return () => {
      ignore = true;
    };
  }, [deckId]);

  const handleSpeak = useCallback((text: string) => {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = "zh-CN";
      window.speechSynthesis.speak(utterance);
    }
  }, []);

  const handleConfirmDeleteWord = useCallback(async () => {
    if (!wordToDelete) return;

    setIsDeleting(true);
    const res = await removeWordFromDeck(deckId, wordToDelete.id);

    if (res.success) {
      setWords((prev) => prev.filter((w) => w.id !== wordToDelete.id));
      setWordToDelete(null);
    } else {
      alert(res.error || "Không thể xóa từ lúc này.");
    }
    setIsDeleting(false);
  }, [deckId, wordToDelete]);

  const filteredWords = useMemo(() => {
    if (!searchFilter.trim()) return words;
    const term = searchFilter.toLowerCase().trim();
    return words.filter(
      (w) =>
        w.hanzi.includes(term) ||
        w.traditional?.includes(term) ||
        w.pinyin.toLowerCase().includes(term) ||
        w.pinyinClean.toLowerCase().includes(term) ||
        w.hanviet.toLowerCase().includes(term) ||
        w.meaningVi.toLowerCase().includes(term)
    );
  }, [words, searchFilter]);

  return {
    deck,
    words,
    filteredWords,
    searchFilter,
    setSearchFilter,
    isLoading,
    progress,
    wordToDelete,
    setWordToDelete,
    isDeleting,
    handleSpeak,
    handleConfirmDeleteWord,
  };
}
