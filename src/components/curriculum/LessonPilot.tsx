"use client";
import { useLessonField, useLessonVisit } from "./CurriculumProgress";

import { useEffect, useRef } from "react";
import { ArrowRight, Volume2 } from "lucide-react";
import { LessonWriting } from "./LessonWriting";
import { TextbookReading } from "./TextbookReading";
import { quizForAudio } from "@/core/curriculum/lesson-one-quiz";
import {
  lessonOneAudio,
  lessonOneWords,
  lessonOneWritingChars,
} from "@/core/curriculum/lesson-one";
import { lessonOnePrimaryClass, lessonOneSecondaryClass } from "./lesson-one/lesson-one-clips";
import { useLessonOneAudio } from "./lesson-one/useLessonOneAudio";
import {
  LessonOneAudioBar,
  LessonOneHeader,
  LessonOneLicenseFooter,
} from "./lesson-one/LessonOneChrome";
import { LessonOneGoalsSection } from "./lesson-one/LessonOneGoalsSection";
import { LessonOneVocabSection } from "./lesson-one/LessonOneVocabSection";
import { LessonOnePhoneticsSection } from "./lesson-one/LessonOnePhoneticsSection";
import { LessonOneQuizSection } from "./lesson-one/LessonOneQuizSection";

export function LessonPilot() {
  const key = "hanyu/v1/l1";
  useLessonVisit(key);
  const [step, setStep] = useLessonField(key, "step", 0);
  const [writingWord, setWritingWord] = useLessonField<string | null>(key, "writingWord", null);
  const [written, setWritten] = useLessonField<string[]>(key, "written", []);
  const [question, setQuestion] = useLessonField(key, "question", 0);
  const [quizLocal, setQuizLocal] = useLessonField(key, "quizLocal", false);
  const [selected, setSelected] = useLessonField<number | null>(key, "selected", null);
  const [submitted, setSubmitted] = useLessonField(key, "submitted", false);
  const [answers, setAnswers] = useLessonField<boolean[]>(key, "answers", []);
  const [finished, setFinished] = useLessonField(key, "finished", false);
  const {
    audioMessage,
    setAudioMessage,
    localAvailable,
    repeat,
    setRepeat,
    playing,
    slow,
    setSlow,
    readingCue,
    stopAudio,
    speak,
    audioButtonLabel,
    canSpeak,
  } = useLessonOneAudio();
  const headingRef = useRef<HTMLHeadingElement>(null);
  const startedRef = useRef(false);
  const questions = quizForAudio(quizLocal);
  const current = questions[question] ?? questions[0];

  useEffect(() => {
    if (startedRef.current) headingRef.current?.focus();
    startedRef.current = true;
  }, [step, question, finished]);

  function playSection(target: string, label: string) {
    return localAvailable && Object.hasOwn(lessonOneAudio, target) ? (
      <button
        className={lessonOneSecondaryClass}
        aria-pressed={playing === target}
        onClick={() => speak(target)}
      >
        <Volume2 aria-hidden="true" className="size-4" />
        {playing === target ? "Dừng" : label}
      </button>
    ) : null;
  }

  function nextQuestion() {
    if (!submitted) return;
    stopAudio();
    if (question === questions.length - 1) setFinished(true);
    else {
      setQuestion((q) => q + 1);
      setSelected(null);
      setSubmitted(false);
    }
  }

  function reset() {
    stopAudio();
    setStep(0);
    setQuestion(0);
    setSelected(null);
    setSubmitted(false);
    setAnswers([]);
    setFinished(false);
    setWritten([]);
    setWritingWord(null);
    setAudioMessage("");
  }

  function submit() {
    if (selected === null || submitted) return;
    stopAudio();
    setAnswers((a) => [...a, selected === current.answer]);
    setSubmitted(true);
  }

  const percent = finished
    ? 100
    : Math.round(((step + (step === 5 ? answers.length / questions.length : 0)) / 6) * 100);

  return (
    <div className="mx-auto max-w-5xl space-y-5 pb-8">
      <LessonOneHeader step={step} finished={finished} percent={percent} />
      <section className="space-y-5 rounded-2xl border border-[#E2E8F0] bg-white p-5 sm:p-7">
        {!finished && (
          <LessonOneAudioBar
            slow={slow}
            repeat={repeat}
            onToggleSlow={() => {
              stopAudio();
              setSlow((v) => !v);
            }}
            onToggleRepeat={() => {
              stopAudio();
              setRepeat((v) => !v);
            }}
          />
        )}
        {finished || step === 5 ? (
          <LessonOneQuizSection
            headingRef={headingRef}
            finished={finished}
            localAvailable={localAvailable}
            questions={questions}
            question={question}
            current={current}
            selected={selected}
            submitted={submitted}
            answers={answers}
            playing={playing}
            onSelect={setSelected}
            onSubmit={submit}
            onNext={nextQuestion}
            onReset={reset}
            onSpeak={speak}
            playSection={playSection}
          />
        ) : step === 0 ? (
          <LessonOneGoalsSection headingRef={headingRef} playing={playing} onSpeak={speak} />
        ) : step === 1 ? (
          <>
            <h2 ref={headingRef} tabIndex={-1} className="text-xl font-semibold focus:outline-none">
              Bài khóa · Xin chào
            </h2>
            <TextbookReading
              onSpeak={speak}
              playing={playing}
              localAvailable={localAvailable}
              cue={readingCue}
            />
          </>
        ) : step === 3 ? (
          <LessonOnePhoneticsSection
            headingRef={headingRef}
            playing={playing}
            localAvailable={localAvailable}
            onSpeak={speak}
            audioButtonLabel={audioButtonLabel}
          />
        ) : step === 2 ? (
          <LessonOneVocabSection
            headingRef={headingRef}
            playing={playing}
            writingWord={writingWord}
            setWritingWord={setWritingWord}
            onSpeak={speak}
            stopAudio={stopAudio}
            canSpeak={canSpeak}
            audioButtonLabel={audioButtonLabel}
            playSection={playSection}
          />
        ) : (
          <>
            <h2 ref={headingRef} tabIndex={-1} className="text-xl font-semibold focus:outline-none">
              Tập viết chữ Hán · 写汉字
            </h2>
            <LessonWriting
              characters={lessonOneWritingChars}
              words={lessonOneWords}
              completed={written}
              onComplete={(c) => setWritten((v) => (v.includes(c) ? v : [...v, c]))}
              onSpeak={speak}
              canSpeak={canSpeak}
              onFinished={() => {
                stopAudio();
                setQuizLocal(localAvailable);
                setStep(5);
              }}
            />
          </>
        )}
        <p
          role="status"
          className={
            audioMessage.startsWith("Không") || audioMessage.includes("chưa có")
              ? "text-sm text-red-700"
              : "sr-only"
          }
        >
          {audioMessage}
        </p>
        {!finished && step < 4 && <LessonOneLicenseFooter />}
        {!finished && step < 5 && (
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E2E8F0] pt-4">
            {step > 0 ? (
              <button
                className={lessonOneSecondaryClass}
                onClick={() => {
                  stopAudio();
                  setStep((s) => s - 1);
                }}
              >
                Quay lại
              </button>
            ) : (
              <span />
            )}
            <button
              className={lessonOnePrimaryClass}
              onClick={() => {
                stopAudio();
                setWritingWord(null);
                if (step === 4) setQuizLocal(localAvailable);
                setStep((s) => s + 1);
              }}
            >
              {step === 4 ? "Bắt đầu kiểm tra" : step === 3 ? "Sang tập viết" : "Tiếp tục"}
              <ArrowRight aria-hidden="true" className="size-4" />
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
