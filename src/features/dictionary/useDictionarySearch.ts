"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import {
  dictionarySearchUrl,
  type DictionarySearchMode,
} from "@/core/dictionary/search";

export interface DictionaryWordItem {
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

export type DictionaryDetailTab = "definition" | "strokes";

export function useDictionarySearch(): {
  query: string;
  setQuery: (value: string) => void;
  searchMode: DictionarySearchMode;
  setSearchMode: (mode: DictionarySearchMode) => void;
  results: DictionaryWordItem[];
  selectedWord: DictionaryWordItem | null;
  setSelectedWord: (word: DictionaryWordItem | null) => void;
  isLoading: boolean;
  inputRef: RefObject<HTMLInputElement | null>;
  detailTab: DictionaryDetailTab;
  setDetailTab: (tab: DictionaryDetailTab) => void;
  isAddToDeckOpen: boolean;
  setIsAddToDeckOpen: (fn: (prev: boolean) => boolean) => void;
  isHandwritingOpen: boolean;
  setIsHandwritingOpen: (fn: (prev: boolean) => boolean) => void;
  selectQuery: (value: string) => void;
  clearQuery: () => void;
  handleSpeak: (text: string) => void;
} {
  const [query, setQuery] = useState("");
  const [searchMode, setSearchMode] = useState<DictionarySearchMode>("all");
  const [results, setResults] = useState<DictionaryWordItem[]>([]);
  const [selectedWord, setSelectedWord] = useState<DictionaryWordItem | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const [detailTab, setDetailTab] = useState<DictionaryDetailTab>("definition");
  const [isAddToDeckOpen, setIsAddToDeckOpen] = useState(false);
  const [isHandwritingOpen, setIsHandwritingOpen] = useState(false);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "/" && document.activeElement !== inputRef.current) {
        e.preventDefault();
        inputRef.current?.focus();
      } else if (e.altKey && (e.key === "w" || e.key === "W")) {
        e.preventDefault();
        setIsHandwritingOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  useEffect(() => {
    const timer = setTimeout(async () => {
      const trimmed = query.trim();
      if (!trimmed) {
        setResults([]);
        setSelectedWord(null);
        setIsLoading(false);
        return;
      }

      setIsLoading(true);
      try {
        const res = await fetch(dictionarySearchUrl(trimmed, searchMode));
        const data = await res.json();
        const found = data.results || [];
        setResults(found);
        setSelectedWord(found.length > 0 ? found[0] : null);
      } catch (err) {
        console.error("Lỗi khi tìm kiếm:", err);
      } finally {
        setIsLoading(false);
      }
    }, query.trim() ? 300 : 0);

    return () => clearTimeout(timer);
  }, [query, searchMode]);

  const handleSpeak = (text: string) => {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = "zh-CN";
      window.speechSynthesis.speak(utterance);
    }
  };

  const selectQuery = (value: string) => {
    setQuery(value);
    inputRef.current?.focus();
  };

  const clearQuery = () => {
    setQuery("");
    inputRef.current?.focus();
  };

  return {
    query,
    setQuery,
    searchMode,
    setSearchMode,
    results,
    selectedWord,
    setSelectedWord,
    isLoading,
    inputRef,
    detailTab,
    setDetailTab,
    isAddToDeckOpen,
    setIsAddToDeckOpen,
    isHandwritingOpen,
    setIsHandwritingOpen,
    selectQuery,
    clearQuery,
    handleSpeak,
  };
}
