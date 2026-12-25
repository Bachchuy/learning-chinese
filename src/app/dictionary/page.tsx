"use client";

import { DictionaryDiscoverView } from "@/features/dictionary/DictionaryDiscoverView";
import { DictionaryMasterDetail } from "@/features/dictionary/DictionaryMasterDetail";
import { DictionarySearchHeader } from "@/features/dictionary/DictionarySearchHeader";
import { useDictionarySearch } from "@/features/dictionary/useDictionarySearch";

export default function DictionaryPage() {
  const {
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
  } = useDictionarySearch();

  return (
    <div className="space-y-6 max-w-6xl mx-auto pb-12">
      <DictionarySearchHeader
        query={query}
        onQueryChange={setQuery}
        searchMode={searchMode}
        onSearchModeChange={setSearchMode}
        isLoading={isLoading}
        isHandwritingOpen={isHandwritingOpen}
        onToggleHandwriting={() => setIsHandwritingOpen((prev) => !prev)}
        onCloseHandwriting={() => setIsHandwritingOpen(() => false)}
        inputRef={inputRef}
        onSelectQuery={selectQuery}
        onClearQuery={clearQuery}
      />

      {!query.trim() ? (
        <DictionaryDiscoverView
          searchMode={searchMode}
          onModeSelect={(mode) => {
            setSearchMode(mode);
            inputRef.current?.focus();
          }}
          onSelectWord={selectQuery}
        />
      ) : (
        <DictionaryMasterDetail
          query={query}
          isLoading={isLoading}
          results={results}
          selectedWord={selectedWord}
          onSelectWord={setSelectedWord}
          detailTab={detailTab}
          onDetailTabChange={setDetailTab}
          isAddToDeckOpen={isAddToDeckOpen}
          onToggleAddToDeck={() => setIsAddToDeckOpen((prev) => !prev)}
          onCloseAddToDeck={() => setIsAddToDeckOpen(() => false)}
          onSpeak={handleSpeak}
        />
      )}
    </div>
  );
}
