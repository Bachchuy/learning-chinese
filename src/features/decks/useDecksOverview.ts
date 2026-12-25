"use client";

import { useCallback, useEffect, useState } from "react";
import { deleteDeck, getSystemDecks, getUserDecks } from "@/server/actions/decks";
import { getFsrsProgress, type FsrsProgress } from "@/server/actions/progress";
import type { DeckItem } from "./types";

export function useDecksOverview() {
  const [systemDeck, setSystemDeck] = useState<DeckItem | null>(null);
  const [userDecks, setUserDecks] = useState<DeckItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [deckToDelete, setDeckToDelete] = useState<DeckItem | null>(null);
  const [isDeletingDeck, setIsDeletingDeck] = useState(false);
  const [progress, setProgress] = useState<FsrsProgress | null>(null);

  const loadDecks = useCallback(async () => {
    try {
      const [sys, user, prog] = await Promise.all([
        getSystemDecks(),
        getUserDecks(),
        getFsrsProgress(),
      ]);
      setSystemDeck(sys as DeckItem | null);
      setUserDecks(user as DeckItem[]);
      setProgress(prog);
    } catch (err) {
      console.error("Lỗi tải bộ thẻ:", err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadDecks();
    }, 0);
    return () => clearTimeout(timer);
  }, [loadDecks]);

  const handleConfirmDeleteDeck = useCallback(async () => {
    if (!deckToDelete) return;

    setIsDeletingDeck(true);
    try {
      const res = await deleteDeck(deckToDelete.id);
      if (res.success) {
        setUserDecks((prev) => prev.filter((d) => d.id !== deckToDelete.id));
        setDeckToDelete(null);
      } else {
        alert(res.error || "Không thể xóa bộ thẻ lúc này");
      }
    } catch (err) {
      console.error("Lỗi khi xóa:", err);
      alert("Đã xảy ra lỗi khi xóa");
    } finally {
      setIsDeletingDeck(false);
    }
  }, [deckToDelete]);

  return {
    systemDeck,
    userDecks,
    isLoading,
    isModalOpen,
    setIsModalOpen,
    deckToDelete,
    setDeckToDelete,
    isDeletingDeck,
    progress,
    loadDecks,
    handleConfirmDeleteDeck,
  };
}
