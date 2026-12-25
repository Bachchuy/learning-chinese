"use client";
import { useLessonField, useLessonVisit } from "./CurriculumProgress";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Check, CheckCircle2, RotateCcw, Volume2, X } from "lucide-react";
import { useReadingCue } from "./KaraokeReading";
import { lessonOneReadingCues } from "@/core/curriculum/karaoke";
import { LessonWriting, VocabularyWriting } from "./LessonWriting";
import { TextbookReading } from "./TextbookReading";
import { PhoneticMatrix } from "./PhoneticMatrix";
import { quizForAudio } from "@/core/curriculum/lesson-one-quiz";
import { greetingPilot } from "@/core/curriculum/catalog";
import {
  lessonOneAudio,
  lessonOneWords,
  lessonOneWritingChars,
} from "@/core/curriculum/lesson-one";
import audioCredits from "../../../public/audio/hanyu/v1/l1-native-v2/credits.json";

const sections = ["Mục tiêu", "Bài khóa", "Từ vựng", "Phát âm", "Tập viết", "Kiểm tra"];
const tones = [
  { n: 1, mark: "jī", label: "Cao, ngang", path: "M12 14 L76 14" },
  { n: 2, mark: "jí", label: "Đi lên", path: "M12 54 L76 14" },
  { n: 3, mark: "jǐ", label: "Hạ rồi lên", path: "M12 31 Q34 68 45 58 L76 14" },
  { n: 4, mark: "jì", label: "Rơi xuống", path: "M12 14 L76 62" },
];

const clips: Record<string, string> = {
  你: "ni",
  好: "hao",
  你好: "nihao",
  白: "bai",
  马: "ma",
  tone1: "tone1",
  tone2: "tone2",
  tone3: "tone3",
  tone4: "tone4",
  "b / p": "bp",
  "d / t": "dt",
  "g / k": "gk",
};
function availableClip(target: string) {
  return Object.hasOwn(audioCredits, clips[target]);
}
const pairs = [
  { label: "b / p", example: "bǎo / pǎo" },
  { label: "d / t", example: "dài / tài" },
  { label: "g / k", example: "gù / kù" },
];

const primary =
  "inline-flex min-h-12 items-center justify-center gap-2 rounded-lg bg-[var(--primary)] px-5 text-sm font-semibold text-white hover:bg-[var(--primary-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--primary)] disabled:opacity-40";
const secondary =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-[#8190A6] bg-white px-4 text-sm font-medium text-[#0F172A] hover:bg-[#F8FAFC] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--primary)]";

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
  const [audioMessage, setAudioMessage] = useState("");
  const [localAvailable, setLocalAvailable] = useState(false);
  const [repeat, setRepeat] = useState(false);
  const playerRef = useRef<HTMLAudioElement | null>(null);
  const [playing, setPlaying] = useState<string | null>(null);
  const [slow, setSlow] = useState(false);
  const readingCue = useReadingCue(playerRef, playing, lessonOneReadingCues);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const startedRef = useRef(false);
  const questions = quizForAudio(quizLocal);
  const current = questions[question] ?? questions[0];

  useEffect(() => {
    if (startedRef.current) headingRef.current?.focus();
    startedRef.current = true;
  }, [step, question, finished]);
  useEffect(
    () => () => {
      const audio = playerRef.current;
      if (audio) {
        audio.onended = null;
        audio.onerror = null;
        audio.pause();
      }
      playerRef.current = null;
    },
    []
  );

  useEffect(() => {
    const ctrl = new AbortController();
    fetch("/api/local-textbook-audio/hanyu/v1/l1?clip=reading", {
      method: "HEAD",
      cache: "no-store",
      signal: ctrl.signal,
    })
      .then((r) => {
        if (!ctrl.signal.aborted) setLocalAvailable(r.ok);
      })
      .catch(() => {});
    return () => ctrl.abort();
  }, []);

  function stopAudio() {
    const audio = playerRef.current;
    if (audio) {
      audio.onended = null;
      audio.onerror = null;
      audio.pause();
    }
    playerRef.current = null;
    setPlaying(null);
    setAudioMessage("");
  }

  async function speak(target: string, once = false) {
    const wasPlaying = playing === target;
    stopAudio();
    if (wasPlaying && !once) return;
    const word = lessonOneWords.find((w) => w.hanzi === target);
    const segment = /^tone[1-4]$/.test(target) ? "original-" + target : (word?.clip ?? target);
    const local = localAvailable && Object.hasOwn(lessonOneAudio, segment);
    const clip = clips[target];
    if (!local && (!clip || !availableClip(target))) {
      setAudioMessage("Bản thu này hiện chưa có trên thiết bị.");
      return;
    }
    const audio = new Audio(
      local
        ? `/api/local-textbook-audio/hanyu/v1/l1?clip=${encodeURIComponent(segment)}`
        : `/audio/hanyu/v1/l1-native-v2/${clip}.mp3`
    );
    audio.loop = !once && repeat;
    audio.playbackRate = slow ? 0.75 : 1;
    audio.preservesPitch = true;
    playerRef.current = audio;
    setPlaying(target);
    setAudioMessage("Đang tải âm thanh…");
    const fail = () => {
      if (playerRef.current !== audio) return;
      stopAudio();
      setAudioMessage("Không phát được âm thanh. Hãy bấm loa để thử lại.");
    };
    audio.onended = () => {
      if (playerRef.current !== audio) return;
      stopAudio();
      setAudioMessage("Đã phát xong.");
    };
    audio.onerror = fail;
    try {
      await audio.play();
      if (playerRef.current === audio)
        setAudioMessage(
          local
            ? "Đang phát đoạn trích giáo trình gốc."
            : "Đang phát mẫu Quan thoại có giấy phép mở."
        );
    } catch {
      fail();
    }
  }
  function audioButtonLabel(target: string, label: string) {
    return playing === target ? `Dừng ${label}` : `Nghe ${label}`;
  }
  function canSpeak(target: string) {
    const word = lessonOneWords.find((w) => w.hanzi === target);
    return (
      (localAvailable && Object.hasOwn(lessonOneAudio, word?.clip ?? target)) ||
      availableClip(target)
    );
  }
  function playSection(target: string, label: string) {
    return localAvailable && Object.hasOwn(lessonOneAudio, target) ? (
      <button className={secondary} aria-pressed={playing === target} onClick={() => speak(target)}>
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
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link
          href="/learn/hanyu"
          className="inline-flex min-h-11 items-center gap-2 text-sm text-[#475569] focus-visible:outline-2"
        >
          <ArrowLeft aria-hidden="true" className="size-4" /> Mục lục
        </Link>
        <span className="rounded-md border border-[#E2E8F0] bg-white px-3 py-1.5 text-xs font-medium text-[#475569]">
          Bài 1
        </span>
      </div>
      <header className="space-y-2">
        <p className="text-xs font-mono font-semibold tracking-wider text-[#0369A1]">
          HÁN NGỮ · QUYỂN 01 · BÀI 01
        </p>
        <h1 className="text-3xl font-bold tracking-tight">Chào hỏi và phát âm</h1>
        <div className="flex items-center justify-between text-xs font-medium text-[#475569]">
          <span>{finished ? "Hoàn tất phiên học" : `Phần ${step + 1}/6 · ${sections[step]}`}</span>
          <span className="font-mono tabular-nums">{percent}%</span>
        </div>
        <div
          role="progressbar"
          aria-label="Tiến độ phiên học"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={percent}
          className="h-2 overflow-hidden rounded-full bg-[#E2E8F0]"
        >
          <div
            className="h-full rounded-full bg-[var(--primary)] motion-safe:transition-[width]"
            style={{ width: `${percent}%` }}
          />
        </div>
        <ol
          aria-label="Các phần bài học"
          className="grid grid-cols-3 sm:grid-cols-6 gap-1 text-center text-[11px] sm:text-xs"
        >
          {sections.map((s, i) => (
            <li
              key={s}
              aria-current={!finished && step === i ? "step" : undefined}
              className={`rounded-md px-1 py-2 ${finished || i < step ? "bg-[#F8FAFC] text-[#475569]" : i === step ? "bg-[var(--primary-subtle)] font-semibold text-[var(--primary)]" : "text-[#64748B]"}`}
            >
              {finished || i < step ? (
                <Check aria-hidden="true" className="mr-0.5 inline size-3" />
              ) : null}
              {s}
            </li>
          ))}
        </ol>
      </header>
      <section className="space-y-5 rounded-2xl border border-[#E2E8F0] bg-white p-5 sm:p-7">
        {!finished && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E8F0] pb-3">
            <span className="text-xs text-[#475569]">{"Phát âm"}</span>
            <button
              type="button"
              aria-pressed={slow}
              onClick={() => {
                stopAudio();
                setSlow((v) => !v);
              }}
              className={secondary}
            >
              {slow ? "Chậm 0,75×" : "Thường 1×"}
            </button>
            <button
              type="button"
              aria-pressed={repeat}
              onClick={() => {
                stopAudio();
                setRepeat((v) => !v);
              }}
              className={secondary}
            >
              {repeat ? "Lặp: Bật" : "Lặp: Tắt"}
            </button>
          </div>
        )}
        {finished ? (
          <>
            <div className="space-y-2 text-center">
              <CheckCircle2 aria-hidden="true" className="mx-auto size-10 text-[#0369A1]" />
              <h2 ref={headingRef} tabIndex={-1} className="text-2xl font-bold focus:outline-none">
                Hoàn thành học thử
              </h2>
              <p className="font-mono text-4xl font-bold tabular-nums text-[var(--primary)]">
                {answers.filter(Boolean).length}/{questions.length}
              </p>
              <p className="text-sm text-[#475569]">Câu trả lời đúng.</p>
            </div>
            <div className="space-y-2">
              {questions.map((q, i) => (
                <div key={q.id} className="flex gap-2 border-t border-[#E2E8F0] py-3 text-sm">
                  {answers[i] ? (
                    <Check aria-hidden="true" className="size-5 shrink-0 text-[#047857]" />
                  ) : (
                    <X aria-hidden="true" className="size-5 shrink-0 text-[#BE123C]" />
                  )}
                  <span>
                    {answers[i] ? "Đúng" : "Cần ôn lại"} · {q.prompt}
                  </span>
                </div>
              ))}
            </div>
            <div className="flex flex-wrap gap-3">
              <button className={primary} onClick={reset}>
                <RotateCcw aria-hidden="true" className="size-4" /> Học lại
              </button>
              <Link className={secondary} href="/learn/hanyu">
                Về mục lục
              </Link>
            </div>
          </>
        ) : step === 0 ? (
          <>
            <h2 ref={headingRef} tabIndex={-1} className="text-xl font-semibold focus:outline-none">
              Bạn sẽ học được gì?
            </h2>
            <div className="rounded-lg border-l-4 border-[var(--primary)] bg-[var(--primary-subtle)] p-5">
              <p
                lang="zh-Hans"
                className="hanzi text-6xl font-bold leading-tight text-[var(--primary)]"
              >
                你好
              </p>
              <p className="mt-2 text-lg font-medium">nǐ hǎo</p>
              <p className="mt-1 text-sm text-[#0369A1]">NHĨ HẢO · Xin chào</p>
              <button
                className={`${secondary} mt-4`}
                aria-pressed={playing === "你好"}
                onClick={() => speak("你好")}
              >
                <Volume2 aria-hidden="true" className="size-4" />{" "}
                {playing === "你好" ? "Dừng phát âm" : "Nghe phát âm"}
              </button>
            </div>
            <ul className="space-y-3">
              {greetingPilot.goals.map((g) => (
                <li key={g} className="flex gap-2 text-sm leading-6">
                  <Check aria-hidden="true" className="mt-1 size-4 shrink-0 text-[#0369A1]" />
                  {g}
                </li>
              ))}
            </ul>
          </>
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
          <>
            <h2 ref={headingRef} tabIndex={-1} className="text-xl font-semibold focus:outline-none">
              Ngữ âm · 语音
            </h2>
            <PhoneticMatrix playing={playing} onSpeak={speak} available={localAvailable} />
            <h3 className="text-lg font-semibold">Bốn thanh điệu · 声调</h3>
            <p className="text-sm leading-6 text-[#475569]">
              Đường nét biểu diễn cao độ khái quát khi đọc từng âm tiết riêng lẻ. Trong lời nói liên
              tục, thanh điệu có thể biến đổi.
            </p>
            <div className="grid grid-cols-2 gap-3">
              {tones.map((t) => (
                <div
                  key={t.n}
                  className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3 sm:p-4"
                >
                  <div className="flex items-baseline justify-between">
                    <span className="flex flex-wrap gap-1 text-2xl font-semibold text-[var(--primary)]">
                      {localAvailable
                        ? ["a", "i", "u"].map((v, i) => {
                            const id = `tone-${t.n}-${v}`;
                            const label = [
                              ["ā", "ī", "ū"],
                              ["á", "í", "ú"],
                              ["ǎ", "ǐ", "ǔ"],
                              ["à", "ì", "ù"],
                            ][t.n - 1][i];
                            return (
                              <button
                                key={id}
                                type="button"
                                aria-label={`Nghe ${label}`}
                                aria-pressed={playing === id}
                                onClick={() => speak(id)}
                                className={`min-h-11 min-w-9 rounded-md px-1 focus-visible:outline-2 motion-safe:active:scale-95 ${playing === id ? "bg-blue-700 text-white motion-safe:animate-pulse" : "hover:bg-blue-100"}`}
                              >
                                {label}
                              </button>
                            );
                          })
                        : t.mark}
                    </span>
                    <span className="font-mono text-xs text-[#475569]">0{t.n}</span>
                  </div>
                  <svg
                    viewBox="0 0 88 76"
                    className="mx-auto my-2 h-20 w-full max-w-36"
                    aria-hidden="true"
                  >
                    <path
                      d="M8 14H80 M8 38H80 M8 62H80"
                      fill="none"
                      stroke="#E2E8F0"
                      strokeDasharray="3 3"
                    />
                    <path
                      d={t.path}
                      fill="none"
                      stroke="var(--primary)"
                      strokeWidth="3"
                      strokeLinecap="round"
                    />
                  </svg>
                  <p className="text-sm font-medium">
                    Thanh {t.n} · {t.label}
                  </p>
                  <button
                    type="button"
                    aria-pressed={playing === `tone${t.n}`}
                    aria-label={audioButtonLabel(`tone${t.n}`, `thanh ${t.n}`)}
                    onClick={() => speak(`tone${t.n}`)}
                    className={`${secondary} mt-3 w-full`}
                  >
                    <Volume2 aria-hidden="true" className="size-4" />
                    {playing === `tone${t.n}` ? "Dừng" : "Nghe"}
                  </button>
                </div>
              ))}
            </div>
            <div className="space-y-2 border-t border-[#E2E8F0] pt-4">
              <h3 className="font-semibold">Thanh mẫu bật hơi</h3>
              <p className="text-sm leading-6 text-[#475569]">
                Đặt bàn tay trước miệng khi tập. Trong các cặp dưới đây, âm bên phải bật hơi mạnh
                hơn âm bên trái.
              </p>
              <div className="grid grid-cols-3 gap-2">
                {pairs.map((pair) => (
                  <div
                    key={pair.label}
                    className="rounded-md bg-[var(--primary-subtle)] p-2 text-center text-[var(--primary)]"
                  >
                    <p className="font-mono text-lg font-semibold">{pair.label}</p>
                    <p className="text-sm">{pair.example}</p>
                    {availableClip(pair.label) ? (
                      <button
                        type="button"
                        aria-label={audioButtonLabel(pair.label, pair.label)}
                        aria-pressed={playing === pair.label}
                        onClick={() => speak(pair.label)}
                        className="mx-auto mt-1 flex size-11 items-center justify-center rounded-md hover:bg-white focus-visible:outline-2"
                      >
                        <Volume2 aria-hidden="true" className="size-5" />
                      </button>
                    ) : (
                      <p className="mt-2 text-xs text-[#475569]">Chưa có bản thu</p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </>
        ) : step === 2 ? (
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
                        onClick={() => speak(word.hanzi)}
                      >
                        <Volume2 aria-hidden="true" className="size-5" />
                      </button>
                    ) : (
                      <span className="text-xs text-[#475569]">Chưa có bản thu</span>
                    )}
                    <button
                      type="button"
                      className={secondary + " shrink-0"}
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
                        setWritingWord(null);
                      }}
                      onSpeak={speak}
                      canSpeak={canSpeak}
                    />
                  )}
                </div>
              ))}
            </div>
          </>
        ) : step === 4 ? (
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
        ) : (
          <>
            {question === 0 && localAvailable && (
              <details className="space-y-3 rounded-xl border border-[#E2E8F0] p-4">
                <summary className="cursor-pointer font-semibold">
                  Luyện nghe theo giáo trình (trang 10)
                </summary>
                <div className="mt-3 space-y-3">
                  <p className="text-sm">
                    Đọc các âm tiết ở bốn thanh điệu: yi, wu, yu, ba, da, bu, nü, kou, bai, hei, ma,
                    ni, hao.
                  </p>
                  {playSection("exercise-tones", "Nghe luyện thanh điệu")}
                  <p className="text-sm">
                    Biến điệu: nǐ hǎo, měi hǎo, wǔ bǎi, Běihǎi, gěi nǐ, yǔfǎ, kěyǐ, fǔdǎo.
                  </p>
                  {playSection("exercise-sandhi", "Nghe luyện biến điệu")}
                  <p className="text-sm">
                    Phân biệt thanh mẫu: ba/pa, da/ta, ga/ka; tiếp tục với u, ai, ao/ou.
                  </p>
                  {playSection("exercise-initials", "Nghe phân biệt thanh mẫu")}
                  <p className="text-sm">Phân biệt vận mẫu: a/o, e/o, ai/ei, ao/ou.</p>
                  {playSection("exercise-finals", "Nghe phân biệt vận mẫu")}
                  <p className="text-sm">Phân biệt âm và thanh điệu (trang 11).</p>
                  {playSection("exercise-contrast", "Nghe phân biệt âm và thanh")}
                </div>
              </details>
            )}
            <p className="text-xs font-mono font-semibold tracking-wider text-[#0369A1]">
              CÂU {question + 1}/{questions.length}
            </p>
            <h2 ref={headingRef} tabIndex={-1} className="text-xl font-semibold focus:outline-none">
              {current.prompt}
            </h2>
            {current.listen && (
              <button
                type="button"
                className={secondary}
                onClick={() => speak(current.listen!, true)}
                aria-pressed={playing === current.listen}
              >
                <Volume2 aria-hidden="true" className="size-4" />
                Nghe câu hỏi
              </button>
            )}
            <fieldset disabled={submitted} className="space-y-2">
              <legend className="sr-only">Chọn một đáp án</legend>
              {current.choices.map((choice, i) => {
                const correct = submitted && i === current.answer,
                  wrong = submitted && i === selected && i !== current.answer;
                return (
                  <label
                    key={i}
                    className={`flex min-h-[52px] items-center gap-3 rounded-lg border p-3 text-sm font-medium ${submitted ? "cursor-default" : "cursor-pointer"} ${correct ? "border-[#047857] bg-[#ECFDF5]" : wrong ? "border-[#BE123C] bg-[#FFF1F2]" : selected === i ? "border-[var(--primary)] bg-[var(--primary-subtle)]" : "border-[#8190A6] bg-white"} focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-[var(--primary)]`}
                  >
                    <input
                      type="radio"
                      name="pilot-answer"
                      value={i}
                      checked={selected === i}
                      onClick={() => {
                        if (selected === i) void speak(current.audio[i], true);
                      }}
                      onChange={() => {
                        setSelected(i);
                        void speak(current.audio[i], true);
                      }}
                      className="size-4 shrink-0 accent-[var(--primary)]"
                    />
                    <span className="font-mono text-xs text-[#475569]">
                      {String.fromCharCode(65 + i)}
                    </span>
                    <span className="flex-1 text-lg font-medium">{choice}</span>
                    {playing === current.audio[i] ? (
                      <Volume2
                        aria-hidden="true"
                        className="size-5 text-blue-700 motion-safe:animate-pulse"
                      />
                    ) : (
                      <Volume2 aria-hidden="true" className="size-4 text-slate-500" />
                    )}
                    {correct ? (
                      <span className="flex items-center gap-1 text-xs text-[#047857]">
                        <Check aria-hidden="true" className="size-4" />
                        Đúng
                      </span>
                    ) : wrong ? (
                      <span className="flex items-center gap-1 text-xs text-[#BE123C]">
                        <X aria-hidden="true" className="size-4" />
                        Sai
                      </span>
                    ) : null}
                  </label>
                );
              })}
            </fieldset>
            {submitted && (
              <div
                role="status"
                className="rounded-lg border-l-4 border-[var(--primary)] bg-[#F8FAFC] p-4 text-sm leading-6"
              >
                <p className="font-semibold">
                  {selected === current.answer ? "Chính xác!" : "Chưa đúng. Hãy xem lại quy tắc."}
                </p>
                <p className="mt-1 text-[#475569]">{current.explanation}</p>
              </div>
            )}
            <button
              className={`${primary} w-full sm:w-auto`}
              disabled={!submitted && selected === null}
              onClick={submitted ? nextQuestion : submit}
            >
              {submitted
                ? question === questions.length - 1
                  ? "Xem kết quả"
                  : "Câu tiếp theo"
                : "Kiểm tra đáp án"}
              <ArrowRight aria-hidden="true" className="size-4" />
            </button>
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
        {!finished && step < 4 && (
          <details className="text-xs leading-5 text-[#475569]">
            <summary className="cursor-pointer min-h-11 flex items-center font-medium">
              Nguồn bản thu và giấy phép
            </summary>
            <p className="mb-2">
              Shtooka: Wei Gao, Vion Nicolas (
              <a
                className="underline"
                href="https://creativecommons.org/licenses/by/2.0/fr/"
                target="_blank"
                rel="noreferrer"
              >
                CC BY 2.0 FR
              </a>
              ); Yue Tan (
              <a
                className="underline"
                href="https://creativecommons.org/licenses/by-sa/3.0/us/"
                target="_blank"
                rel="noreferrer"
              >
                CC BY-SA 3.0 US
              </a>
              ). Lời chào: Sjors Provoost (
              <a
                className="underline"
                href="https://creativecommons.org/licenses/by-sa/3.0/"
                target="_blank"
                rel="noreferrer"
              >
                CC BY-SA 3.0
              </a>
              ). Các bản thu được chuyển sang MP3, điều chỉnh âm lượng và ghép khoảng nghỉ cho cặp
              đối chiếu; giữ nguyên nội dung.
            </p>
            <a
              className="underline text-[var(--primary)]"
              href="/audio/hanyu/v1/l1-native-v2/credits.json"
              target="_blank"
              rel="noreferrer"
            >
              Danh mục từng bản thu, tác giả, liên kết gốc và giấy phép
            </a>
          </details>
        )}
        {!finished && step < 5 && (
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E2E8F0] pt-4">
            {step > 0 ? (
              <button
                className={secondary}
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
              className={primary}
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
