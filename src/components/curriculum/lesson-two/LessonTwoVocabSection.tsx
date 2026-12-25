import type { Dispatch, RefObject, SetStateAction } from "react";
import { lessonTwoWords } from "@/core/curriculum/lesson-two";
import { VocabularyWriting } from "../LessonWriting";
import { lessonTwoButtonClass, lessonTwoWritingWords } from "./lesson-two-quiz";
import { LessonTwoAudioButton, type SpeakFn } from "./LessonTwoControls";

type Props = {
  headingRef: RefObject<HTMLHeadingElement | null>;
  writingWord: number | null;
  setWritingWord: Dispatch<SetStateAction<number | null>>;
  available: string[];
  playing: string | null;
  onSpeak: SpeakFn;
  onStop: () => void;
  speakChar: (char: string) => void;
  canSpeakChar: (char: string) => boolean;
};

export function LessonTwoVocabSection({
  headingRef,
  writingWord,
  setWritingWord,
  available,
  playing,
  onSpeak,
  onStop,
  speakChar,
  canSpeakChar,
}: Props) {
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 tabIndex={-1} ref={headingRef} className="text-xl font-semibold">
          生词 · 14 từ mới
        </h2>
        <LessonTwoAudioButton
          id="words"
          label="Nghe tất cả từ mới"
          available={available}
          playing={playing}
          onSpeak={onSpeak}
        />
      </div>
      <div className="divide-y divide-slate-200">
        {lessonTwoWords.map(([h, p, hv, type, m], i) => (
          <div key={h}>
            <div
              className={`flex flex-wrap items-center gap-2 sm:gap-3 rounded-md p-3 ${playing === "word-" + i ? "bg-blue-50" : ""}`}
            >
              <span className="w-6 shrink-0 text-xs text-slate-500">{i + 1}</span>
              <span lang="zh-Hans" className="hanzi min-w-16 text-2xl font-semibold text-blue-700">
                {h}
              </span>
              <div className="min-w-0 flex-1">
                <p className="font-semibold">{p}</p>
                <p className="text-xs text-blue-700">
                  {hv} · {type}
                </p>
                <p className="text-sm text-slate-600">{m}</p>
              </div>
              <LessonTwoAudioButton
                id={"word-" + i}
                label={h}
                compact
                available={available}
                playing={playing}
                onSpeak={onSpeak}
              />
              <button
                type="button"
                className={lessonTwoButtonClass + " shrink-0"}
                aria-label={"Tập viết " + h}
                aria-expanded={writingWord === i}
                onClick={() => {
                  onStop();
                  setWritingWord((v) => (v === i ? null : i));
                }}
              >
                Viết
              </button>
            </div>
            {writingWord === i && (
              <VocabularyWriting
                word={lessonTwoWritingWords[i]}
                onClose={() => {
                  onStop();
                  setWritingWord(null);
                }}
                onSpeak={speakChar}
                canSpeak={canSpeakChar}
              />
            )}
          </div>
        ))}
      </div>
    </>
  );
}
