import type { ReactNode, RefObject } from "react";
import { Volume2 } from "lucide-react";
import { lessonOneWords } from "@/core/curriculum/lesson-one";
import { VocabularyWriting } from "../LessonWriting";
import { lessonOneSecondaryClass } from "./lesson-one-clips";

type Props = {
  headingRef: RefObject<HTMLHeadingElement | null>;
  playing: string | null;
  writingWord: string | null;
  setWritingWord: (updater: (prev: string | null) => string | null) => void;
  onSpeak: (target: string, once?: boolean) => void | Promise<void>;
  stopAudio: () => void;
  canSpeak: (target: string) => boolean;
  audioButtonLabel: (target: string, label: string) => string;
  playSection: (target: string, label: string) => ReactNode;
};

export function LessonOneVocabSection({
  headingRef,
  playing,
  writingWord,
  setWritingWord,
  onSpeak,
  stopAudio,
  canSpeak,
  audioButtonLabel,
  playSection,
}: Props) {
  return (
    <>
      <h2 ref={headingRef} tabIndex={-1} className="text-xl font-semibold focus:outline-none">
        Từ mới · 生词
      </h2>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-[#475569]">
          11 từ mới và cụm lời chào theo đúng thứ tự sách.
        </p>
        {playSection("vocab-all", "Nghe tất cả từ mới")}
      </div>
      <div className="divide-y divide-[#E2E8F0]">
        {lessonOneWords.map((word) => (
          <div key={word.hanzi}>
            <div className="flex flex-wrap items-center gap-2 sm:gap-4 py-4">
              <span
                lang="zh-Hans"
                className="hanzi min-w-16 shrink-0 text-3xl font-semibold text-[var(--primary)]"
              >
                {word.hanzi}
              </span>
              <div className="min-w-0 flex-1">
                <p className="font-semibold">{word.pinyin}</p>
                <p className="mt-1 text-xs font-medium text-[#0369A1]">
                  {word.hanViet} · {word.type}
                </p>
                <p className="mt-1 text-sm text-[#475569]">{word.meaning}</p>
              </div>
              {canSpeak(word.hanzi) ? (
                <button
                  aria-label={audioButtonLabel(word.hanzi, word.hanzi)}
                  aria-pressed={playing === word.hanzi}
                  className="flex size-11 shrink-0 items-center justify-center rounded-lg border border-[#8190A6] text-[var(--primary)] hover:bg-[var(--primary-subtle)] focus-visible:outline-2"
                  onClick={() => onSpeak(word.hanzi)}
                >
                  <Volume2 aria-hidden="true" className="size-5" />
                </button>
              ) : (
                <span className="text-xs text-[#475569]">Chưa có bản thu</span>
              )}
              <button
                type="button"
                className={lessonOneSecondaryClass + " shrink-0"}
                aria-label={"Tập viết " + word.hanzi}
                aria-expanded={writingWord === word.hanzi}
                onClick={() => {
                  stopAudio();
                  setWritingWord((v) => (v === word.hanzi ? null : word.hanzi));
                }}
              >
                Viết
              </button>
            </div>
            {writingWord === word.hanzi && (
              <VocabularyWriting
                word={word}
                onClose={() => {
                  stopAudio();
                  setWritingWord(() => null);
                }}
                onSpeak={onSpeak}
                canSpeak={canSpeak}
              />
            )}
          </div>
        ))}
      </div>
    </>
  );
}
