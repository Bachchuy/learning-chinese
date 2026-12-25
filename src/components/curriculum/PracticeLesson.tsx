"use client";
import { useLessonField, useLessonVisit } from "./CurriculumProgress";
import { LessonJourneyStatus } from "./LessonJourneyStatus";
import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Volume2, RotateCcw, Check, Square } from "lucide-react";
import type { bookOnePractice } from "@/core/curriculum/book-one-practice";
type Lesson = (typeof bookOnePractice)[number];
export function PracticeLesson({ lesson }: { lesson: Lesson }) {
  const key = "hanyu/v1/l" + lesson.lesson;
  useLessonVisit(key);
  const [step, setStep] = useLessonField(key, "step", 0),
    [index, setIndex] = useLessonField(key, "index", 0),
    [answer, setAnswer] = useLessonField<number | null>(key, "answer", null),
    [checked, setChecked] = useLessonField(key, "checked", false),
    [score, setScore] = useLessonField(key, "score", 0),
    [done, setDone] = useLessonField(key, "done", false);
  const [pinyin, setPinyin] = useState(true),
    [meaning, setMeaning] = useState(true),
    [available, setAvailable] = useState<string[]>([]),
    [playing, setPlaying] = useState<string | null>(null),
    [message, setMessage] = useState("");
  const player = useRef<HTMLAudioElement | null>(null);
  const endpoint = "/api/local-textbook-audio/hanyu/v1/l" + lesson.lesson;
  useEffect(() => {
    const c = new AbortController();
    fetch(endpoint, { signal: c.signal })
      .then((r) => (r.ok ? r.json() : []))
      .then((x) => {
        if (!c.signal.aborted && Array.isArray(x)) setAvailable(x);
      })
      .catch(() => {});
    return () => {
      c.abort();
      player.current?.pause();
    };
  }, [endpoint]);
  function stop() {
    if (player.current) {
      player.current.onended = null;
      player.current.onerror = null;
      player.current.pause();
      player.current = null;
    }
    setPlaying(null);
  }
  async function speak(id: string) {
    const was = playing === id;
    stop();
    if (was) return;
    if (!available.includes(id)) {
      setMessage("Chưa có đoạn thu đã đối chiếu cho mục này.");
      return;
    }
    const a = new Audio(endpoint + "?clip=" + id);
    player.current = a;
    setPlaying(id);
    setMessage("");
    a.onended = () => {
      if (player.current === a) {
        stop();
        setMessage("Đã phát xong.");
      }
    };
    a.onerror = () => {
      if (player.current === a) {
        stop();
        setMessage("Không phát được bản thu.");
      }
    };
    try {
      await a.play();
    } catch {
      if (player.current === a) {
        stop();
        setMessage("Không phát được bản thu.");
      }
    }
  }
  const button =
    "inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-slate-400 px-4 text-sm font-semibold hover:bg-slate-50 focus-visible:outline-2";
  const primary =
    "inline-flex min-h-12 items-center justify-center gap-2 rounded-lg bg-[var(--primary)] px-5 text-sm font-semibold text-white disabled:opacity-40";
  const audio = (id: string, label: string) =>
    available.includes(id) ? (
      <button
        className={button}
        type="button"
        aria-label={(playing === id ? "Dừng " : "Nghe ") + label}
        aria-pressed={playing === id}
        onClick={() => speak(id)}
      >
        {playing === id ? (
          <Square className="size-4 motion-safe:animate-pulse" />
        ) : (
          <Volume2 className="size-4" />
        )}
      </button>
    ) : null;
  const current = lesson.words[index],
    offsets = [0, 1, 2].map((n) => (index + n) % lesson.words.length),
    order = index % 3 === 0 ? [1, 0, 2] : index % 3 === 1 ? [2, 1, 0] : [0, 2, 1],
    choices = order.map((n) => offsets[n]);
  function reset() {
    stop();
    setStep(0);
    setIndex(0);
    setAnswer(null);
    setChecked(false);
    setScore(0);
    setDone(false);
  }
  return (
    <div className="mx-auto max-w-3xl space-y-5 pb-8">
      <Link href="/learn/hanyu" className={button}>
        <ArrowLeft className="size-4" /> Mục lục
      </Link>
      <header>
        <p className="text-xs font-semibold text-[#0369A1]">
          HÁN NGỮ · QUYỂN 1 · BÀI {lesson.lesson}
        </p>
        <h1 lang="zh-Hans" className="hanzi mt-2 text-3xl font-bold">
          {lesson.title}
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          Bản luyện tập biên soạn theo chủ đề và từ mới đã đối chiếu. Không phải bản số hóa đầy đủ
          bài khóa gốc.
        </p>
      </header>
      <LessonJourneyStatus
        current={step + 1}
        total={3}
        label={["Hội thoại luyện tập", "Từ vựng", "Kiểm tra"][step]}
        done={done}
      />
      <div className="grid grid-cols-3 gap-2">
        {["Hội thoại luyện tập", "Từ vựng", "Kiểm tra"].map((s, i) => (
          <button
            key={s}
            className={`min-h-11 rounded-lg text-xs font-semibold ${step === i ? "bg-blue-100 text-blue-800" : "bg-slate-100 text-slate-600"}`}
            onClick={() => {
              stop();
              setStep(i);
            }}
            aria-current={step === i ? "step" : undefined}
          >
            {s}
          </button>
        ))}
      </div>
      <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 sm:p-7">
        {step === 0 ? (
          <>
            <h2 className="text-lg font-semibold">Hội thoại luyện tập</h2>
            <p className="text-sm text-slate-600">{lesson.focus}</p>
            <div className="flex flex-wrap gap-2">
              <button className={button} onClick={() => setPinyin((v) => !v)} aria-pressed={pinyin}>
                {pinyin ? "Ẩn Pinyin" : "Hiện Pinyin"}
              </button>
              <button
                className={button}
                onClick={() => setMeaning((v) => !v)}
                aria-pressed={meaning}
              >
                {meaning ? "Ẩn nghĩa" : "Hiện nghĩa"}
              </button>
            </div>
            {lesson.lines.map(([h, p, m], i) => (
              <div key={h} className="rounded-lg border border-slate-200 p-4">
                <p className="text-xs text-slate-500">Vai {i === 0 ? "A" : "B"}</p>
                <p lang="zh-Hans" className="hanzi text-2xl font-semibold">
                  {h}
                </p>
                {pinyin && <p className="mt-1">{p}</p>}
                {meaning && <p className="mt-1 text-sm text-slate-600">{m}</p>}
              </div>
            ))}
            <p className="text-xs text-slate-500">
              Hội thoại tự soạn; không ghép âm thanh giáo trình khác nội dung.
            </p>
            <button
              className={primary}
              onClick={() => {
                stop();
                setStep(1);
              }}
            >
              Học từ vựng <ArrowRight className="size-4" />
            </button>
          </>
        ) : step === 1 ? (
          <>
            <h2 className="text-lg font-semibold">Từ vựng · {lesson.words.length} mục chọn lọc</h2>
            <p className="text-xs text-slate-600">
              {available.length} đoạn âm thanh gốc đã khớp tự động; chưa kiểm duyệt bằng tai.
            </p>
            <div className="divide-y divide-slate-200">
              {lesson.words.map(([h, p, m], i) => (
                <div key={h} className="flex items-center gap-3 py-3">
                  <span
                    lang="zh-Hans"
                    className="hanzi min-w-20 text-2xl font-semibold text-blue-700"
                  >
                    {h}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold">{p}</p>
                    <p className="text-sm text-slate-600">{m}</p>
                  </div>
                  {audio("w-" + i, h) ?? (
                    <span className="text-xs text-slate-500">Chưa ghép thu</span>
                  )}
                </div>
              ))}
            </div>
            <button
              className={primary}
              onClick={() => {
                stop();
                setStep(2);
              }}
            >
              Kiểm tra <ArrowRight className="size-4" />
            </button>
          </>
        ) : done ? (
          <>
            <h2 className="text-xl font-semibold">Hoàn thành luyện tập</h2>
            <p className="text-3xl font-bold text-blue-700">
              {score}/{lesson.words.length}
            </p>
            <button className={button} onClick={reset}>
              <RotateCcw className="size-4" />
              Học lại
            </button>
            {lesson.lesson < 15 && (
              <Link className={primary} href={`/learn/hanyu/${lesson.lesson + 1}`}>
                Bài tiếp theo
              </Link>
            )}
          </>
        ) : (
          <>
            <p className="text-xs font-semibold text-blue-700">
              CÂU {index + 1}/{lesson.words.length}
            </p>
            <h2 className="text-lg font-semibold">Chọn chữ có nghĩa: {current[2]}</h2>
            <fieldset disabled={checked} className="space-y-2">
              <legend className="sr-only">Phương án</legend>
              {choices.map((i) => (
                <label
                  key={i}
                  className={`flex min-h-12 items-center gap-3 rounded-lg border p-3 ${checked && i === index ? "border-emerald-600 bg-emerald-50" : answer === i ? "border-blue-600 bg-blue-50" : "border-slate-300"}`}
                >
                  <input
                    type="radio"
                    name="choice"
                    checked={answer === i}
                    onChange={() => {
                      setAnswer(i);
                      void speak("w-" + i);
                    }}
                  />
                  <span lang="zh-Hans" className="hanzi flex-1 text-xl">
                    {lesson.words[i][0]}
                  </span>
                  {playing === "w-" + i ? (
                    <Volume2 className="size-4 text-blue-700 motion-safe:animate-pulse" />
                  ) : available.includes("w-" + i) ? (
                    <Volume2 className="size-4 text-slate-500" />
                  ) : null}
                  {checked && i === index && <Check className="size-5 text-emerald-700" />}
                </label>
              ))}
            </fieldset>
            {checked && (
              <p role="status" className="rounded-lg bg-slate-50 p-3 text-sm">
                {answer === index ? "Chính xác!" : "Chưa đúng."} {current[0]} · {current[1]} ·{" "}
                {current[2]}
              </p>
            )}
            <button
              className={primary}
              disabled={answer === null}
              onClick={() => {
                stop();
                if (!checked) {
                  setChecked(true);
                  if (answer === index) setScore((v) => v + 1);
                } else if (index === lesson.words.length - 1) setDone(true);
                else {
                  setIndex((v) => v + 1);
                  setAnswer(null);
                  setChecked(false);
                }
              }}
            >
              {checked
                ? index === lesson.words.length - 1
                  ? "Xem kết quả"
                  : "Câu tiếp theo"
                : "Kiểm tra đáp án"}
            </button>
          </>
        )}
        <p role="status" className="text-xs text-slate-500">
          {message}
        </p>
      </section>
    </div>
  );
}
