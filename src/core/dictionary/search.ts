export type DictionarySearchMode = "all" | "zh-vi" | "vi-zh";

export function dictionaryPlaceholder(mode: DictionarySearchMode): string {
  if (mode === "zh-vi") {
    return "Tìm chữ Hán (你好) hoặc Pinyin (ni3 hao3 / nihao)...";
  }
  if (mode === "vi-zh") {
    return "Tìm nghĩa tiếng Việt (học sinh) hoặc Âm Hán-Việt (thời gian)...";
  }
  return "Tìm chữ Hán, Pinyin, Hán Việt hoặc nghĩa tiếng Việt...";
}

export function dictionarySearchUrl(query: string, mode: DictionarySearchMode): string {
  return `/api/dictionary/search?q=${encodeURIComponent(query.trim())}&mode=${mode}`;
}
