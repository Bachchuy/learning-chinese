import type { Dispatch, RefObject, SetStateAction } from "react";
import { KaraokeReading } from "../KaraokeReading";
import { lessonTwoReadingTokens, type ReadingCue } from "@/core/curriculum/karaoke";
import { lessonTwoReading } from "@/core/curriculum/lesson-two";
import { lessonTwoButtonClass } from "./lesson-two-quiz";
import { LessonTwoAudioButton, type SpeakFn } from "./LessonTwoControls";

type Props = {
  headingRef: RefObject<HTMLHeadingElement | null>;
  pinyin: boolean;
  setPinyin: Dispatch<SetStateAction<boolean>>;
  meaning: boolean;
  setMeaning: Dispatch<SetStateAction<boolean>>;
  readingCue: ReadingCue | null;
  available: string[];
  playing: string | null;
  onSpeak: SpeakFn;
};

export function LessonTwoReadingSection({
  headingRef,
  pinyin,
  setPinyin,
  meaning,
  setMeaning,
  readingCue,
  available,
  playing,
  onSpeak,
}: Props) {
  return (
    <>
      <div className="flex items-center justify-between gap-2">
        <h2 tabIndex={-1} ref={headingRef} className="text-xl font-semibold">
          课文 · Bài khóa đầy đủ
        </h2>
        <LessonTwoAudioButton
          id="reading"
          label="Nghe cả bài khóa"
          available={available}
          playing={playing}
          onSpeak={onSpeak}
        />
      </div>
      <p className="text-sm text-slate-600">Hỏi thăm và nhận xét việc học tiếng Hán.</p>
      <div className="flex flex-wrap gap-2">
        <button
          className={lessonTwoButtonClass}
          onClick={() => setPinyin((v) => !v)}
          aria-pressed={pinyin}
        >
          {pinyin ? "Ẩn Pinyin" : "Hiện Pinyin"}
        </button>
        <button
          className={lessonTwoButtonClass}
          onClick={() => setMeaning((v) => !v)}
          aria-pressed={meaning}
        >
          {meaning ? "Ẩn nghĩa" : "Hiện nghĩa"}
        </button>
      </div>
      {lessonTwoReading.map(([role, , , m], i) => (
        <div
          key={i}
          className={`flex gap-3 rounded-lg border p-4 ${readingCue?.line === i ? "border-blue-600 bg-blue-50" : "border-slate-200"}`}
        >
          <span className="flex size-9 shrink-0 items-center justify-center rounded-md bg-slate-100 font-semibold">
            {role}
          </span>
          <div className="min-w-0 flex-1">
            <KaraokeReading
              tokens={lessonTwoReadingTokens[i]}
              cue={readingCue}
              line={i}
              showPinyin={pinyin}
            />
            {meaning && <p className="mt-1 text-sm text-slate-600">{m}</p>}
          </div>
          <LessonTwoAudioButton
            id={"line-" + i}
            label={"câu " + (i + 1)}
            compact
            available={available}
            playing={playing}
            onSpeak={onSpeak}
          />
        </div>
      ))}
    </>
  );
}
