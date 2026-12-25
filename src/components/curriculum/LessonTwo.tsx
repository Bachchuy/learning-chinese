"use client";
import { useLessonField, useLessonVisit } from "./CurriculumProgress";
import { LessonJourneyStatus } from "./LessonJourneyStatus";
import { useRef, useState } from "react";
import Link from "next/link";
import { LessonWriting } from "./LessonWriting";
import { ArrowLeft, ArrowRight, Headphones } from "lucide-react";
import { writingChars } from "@/core/curriculum/lesson-two";
import {
  LESSON_TWO_SECTIONS,
  lessonTwoButtonClass,
  lessonTwoPrimaryClass,
  lessonTwoWritingWords,
} from "./lesson-two/lesson-two-quiz";
import { useLessonTwoAudio } from "./lesson-two/useLessonTwoAudio";
import { LessonTwoReadingSection } from "./lesson-two/LessonTwoReadingSection";
import { LessonTwoVocabSection } from "./lesson-two/LessonTwoVocabSection";
import { LessonTwoPhoneticsSection } from "./lesson-two/LessonTwoPhoneticsSection";
import { LessonTwoNotesSection } from "./lesson-two/LessonTwoNotesSection";
import { LessonTwoExercisesSection } from "./lesson-two/LessonTwoExercisesSection";
import { LessonTwoQuizSection } from "./lesson-two/LessonTwoQuizSection";

export function LessonTwo() {
  const key = "hanyu/v1/l2";
  useLessonVisit(key);
  const [writingWord, setWritingWord] = useLessonField<number | null>(key, "writingWord", null);
  const [written, setWritten] = useLessonField<string[]>(key, "written", []);
  const [step, setStep] = useLessonField(key, "step", 0);
  const [pinyin, setPinyin] = useState(true);
  const [meaning, setMeaning] = useState(true);
  const [qi, setQi] = useLessonField(key, "qi", 0);
  const [chosen, setChosen] = useLessonField<number | null>(key, "chosen", null);
  const [checked, setChecked] = useLessonField(key, "checked", false);
  const [score, setScore] = useLessonField(key, "score", 0);
  const [done, setDone] = useLessonField(key, "done", false);
  const heading = useRef<HTMLHeadingElement>(null);
  const {
    available,
    source,
    playing,
    status,
    setStatus,
    slow,
    setSlow,
    loop,
    setLoop,
    readingCue,
    stop,
    speak,
    canSpeakChar,
    speakChar,
  } = useLessonTwoAudio();

  function change(n: number) {
    stop();
    setWritingWord(null);
    setStatus("");
    setStep(n);
    requestAnimationFrame(() => heading.current?.focus());
  }

  return (
    <div className="mx-auto max-w-5xl space-y-5 pb-8">
      <Link href="/learn/hanyu" className={lessonTwoButtonClass}>
        <ArrowLeft className="size-4" />
        Mục lục
      </Link>
      <header>
        <p className="text-xs font-semibold tracking-widest text-blue-700">
          HÁN NGỮ · QUYỂN 1 · BÀI 2
        </p>
        <h1 lang="zh-Hans" className="hanzi mt-2 text-4xl font-bold">
          汉语不太难
        </h1>
        <p className="mt-1 text-lg font-semibold text-slate-700">Tiếng Hán không khó lắm</p>
        <p className="mt-2 text-sm text-slate-600">
          Hỏi thăm, nhận xét việc học và luyện vận mẫu mũi.
        </p>
      </header>
      <LessonJourneyStatus
        current={step + 1}
        total={LESSON_TWO_SECTIONS.length}
        label={LESSON_TWO_SECTIONS[step]}
        done={done}
      />
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-7">
        {LESSON_TWO_SECTIONS.map((s, i) => (
          <button
            type="button"
            key={s}
            aria-current={step === i ? "step" : undefined}
            className={`min-h-11 rounded-lg px-2 text-xs font-semibold ${step === i ? "bg-blue-100 text-blue-800" : "bg-slate-100 text-slate-600 hover:bg-slate-200"}`}
            onClick={() => change(i)}
          >
            {s}
          </button>
        ))}
      </div>
      <section className="min-w-0 space-y-5 rounded-xl border border-slate-200 bg-white p-4 sm:p-7">
        <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 pb-3">
          <Headphones className="size-5 text-blue-700" />
          <span className="mr-auto text-xs font-medium text-slate-600">{"Phát âm"}</span>
          <button
            className={lessonTwoButtonClass}
            aria-pressed={slow}
            onClick={() => {
              stop();
              setSlow((v) => !v);
            }}
          >
            {slow ? "Chậm 0,75×" : "Thường 1×"}
          </button>
          <button
            className={lessonTwoButtonClass}
            aria-pressed={loop}
            onClick={() => {
              stop();
              setLoop((v) => !v);
            }}
          >
            {loop ? "Lặp: Bật" : "Lặp: Tắt"}
          </button>
        </div>
        {!available.length && (
          <p className="rounded-lg bg-amber-50 p-3 text-xs text-amber-900">
            Âm thanh chưa sẵn sàng trên thiết bị này.
          </p>
        )}
        {step === 0 ? (
          <LessonTwoReadingSection
            headingRef={heading}
            pinyin={pinyin}
            setPinyin={setPinyin}
            meaning={meaning}
            setMeaning={setMeaning}
            readingCue={readingCue}
            available={available}
            playing={playing}
            onSpeak={speak}
          />
        ) : step === 1 ? (
          <LessonTwoVocabSection
            headingRef={heading}
            writingWord={writingWord}
            setWritingWord={setWritingWord}
            available={available}
            playing={playing}
            onSpeak={speak}
            onStop={stop}
            speakChar={speakChar}
            canSpeakChar={canSpeakChar}
          />
        ) : step === 2 ? (
          <LessonTwoPhoneticsSection
            headingRef={heading}
            available={available}
            playing={playing}
            onSpeak={speak}
          />
        ) : step === 3 ? (
          <LessonTwoNotesSection
            headingRef={heading}
            available={available}
            playing={playing}
            onSpeak={speak}
          />
        ) : step === 4 ? (
          <LessonTwoExercisesSection
            headingRef={heading}
            source={source}
            available={available}
            playing={playing}
            onSpeak={speak}
            onOpenWriting={() => change(5)}
          />
        ) : step === 5 ? (
          <>
            <h2 ref={heading} tabIndex={-1} className="text-xl font-semibold">
              Tập viết chữ Hán · 写汉字
            </h2>
            <LessonWriting
              characters={writingChars}
              words={lessonTwoWritingWords}
              completed={written}
              onComplete={(c) => setWritten((v) => (v.includes(c) ? v : [...v, c]))}
              onSpeak={speakChar}
              canSpeak={canSpeakChar}
              onFinished={() => change(6)}
            />
          </>
        ) : (
          <LessonTwoQuizSection
            headingRef={heading}
            done={done}
            setDone={setDone}
            qi={qi}
            setQi={setQi}
            chosen={chosen}
            setChosen={setChosen}
            checked={checked}
            setChecked={setChecked}
            score={score}
            setScore={setScore}
            playing={playing}
            onSpeak={speak}
            onStop={stop}
          />
        )}
        <p
          role="status"
          className={
            status.startsWith("Không") || status.includes("chưa có")
              ? "text-sm text-red-700"
              : "sr-only"
          }
        >
          {status}
        </p>
        {step < 6 && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-3">
            {step > 0 ? (
              <button className={lessonTwoButtonClass} onClick={() => change(step - 1)}>
                Quay lại
              </button>
            ) : (
              <span />
            )}
            <button className={lessonTwoPrimaryClass} onClick={() => change(step + 1)}>
              Tiếp tục <ArrowRight className="size-4" />
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
