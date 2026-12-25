"use client";
import { useLessonField, useLessonVisit } from "./CurriculumProgress";
import { LessonJourneyStatus } from "./LessonJourneyStatus";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { PronunciationTable } from "./PronunciationTable";
import { LessonWriting, VocabularyWriting } from "./LessonWriting";
import { KaraokeReading, useReadingCue } from "./KaraokeReading";
import { lessonTwoReadingCues, lessonTwoReadingTokens } from "@/core/curriculum/karaoke";
import { ArrowLeft, ArrowRight, Check, Headphones, Square, Volume2 } from "lucide-react";
import { GrammarPattern } from "./GrammarPattern";
import {
  lessonTwoWords,
  lessonTwoReading,
  nasalFinals,
  nasalRows,
  lessonTwoNotes,
  extraNotes,
  exerciseGroups,
  writingChars,
} from "@/core/curriculum/lesson-two";

const endpoint = "/api/local-textbook-audio/hanyu/v1/l2";
const button =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-slate-400 px-3 text-sm font-semibold hover:bg-slate-50 focus-visible:outline-2";
const primary =
  "inline-flex min-h-12 items-center justify-center gap-2 rounded-lg bg-[var(--primary)] px-5 text-sm font-semibold text-white hover:bg-[var(--primary-hover)] focus-visible:outline-2 disabled:opacity-40";
const sections = ["Bài khóa", "Từ mới", "Ngữ âm", "Chú thích", "Luyện tập", "Tập viết", "Kiểm tra"];
const questions = lessonTwoWords.map((w, i) => ({
  prompt: "Chọn chữ có nghĩa: " + w[4],
  correct: i,
  options: [i, (i + 1) % 14, (i + 4) % 14].sort((a, b) => ((a * 7 + i) % 17) - ((b * 7 + i) % 17)),
}));
const extra = [
  { prompt: "Điền từ còn thiếu: 你忙___？", correct: 1, options: [2, 1, 5] },
  { prompt: "Trong câu “___ 忙。” (Rất bận), điền từ nào?", correct: 2, options: [4, 5, 2] },
  { prompt: "Từ nào có nghĩa là nam giới?", correct: 10, options: [9, 10, 7] },
  {
    prompt: "Trong lời hỏi thăm “你___好吗？” (Mẹ bạn khỏe không?), điền từ nào?",
    correct: 7,
    options: [7, 6, 11],
  },
];
type SourceExercises = {
  tones: string[][];
  toneWords: number[];
  neutral: string[];
  half: string[];
  contrast: string[];
  read: string[];
  answer: { prompt: string; examples: string[] }[];
  complete: { prompt: string; examples: string[] }[];
};
function OpenAnswer({
  prompt,
  examples,
  context,
}: {
  prompt: string;
  examples: string[];
  context?: string;
}) {
  const [value, setValue] = useLessonField("hanyu/v1/l2", "open:" + prompt, ""),
    [show, setShow] = useState(false);
  return (
    <div className="space-y-2 rounded-lg border border-slate-200 p-3">
      <p className="font-medium">{prompt}</p>
      {context && <p className="text-sm text-slate-600">{context}</p>}
      <input
        value={value}
        onChange={(e) => setValue(e.target.value)}
        className="min-h-11 w-full rounded-md border border-slate-400 px-3"
        placeholder="Nhập Pinyin hoặc chữ Hán"
        aria-label={prompt}
      />
      <button className={button} onClick={() => setShow((v) => !v)}>
        {show ? "Ẩn gợi ý" : "Xem câu trả lời mẫu"}
      </button>
      {show && (
        <p className="text-sm text-blue-800">
          {examples.join(" / ")} · Tham khảo; có thể có cách trả lời khác.
        </p>
      )}
    </div>
  );
}
const writingWords = lessonTwoWords.map(([hanzi, pinyin, , , meaning]) => ({
  hanzi,
  pinyin,
  meaning,
}));
export function LessonTwo() {
  const key = "hanyu/v1/l2";
  useLessonVisit(key);
  const [writingWord, setWritingWord] = useLessonField<number | null>(key, "writingWord", null),
    [written, setWritten] = useLessonField<string[]>(key, "written", []);
  const [step, setStep] = useLessonField(key, "step", 0),
    [available, setAvailable] = useState<string[]>([]),
    [source, setSource] = useState<SourceExercises | null>(null),
    [playing, setPlaying] = useState<string | null>(null),
    [status, setStatus] = useState(""),
    [slow, setSlow] = useState(false),
    [loop, setLoop] = useState(false),
    [pinyin, setPinyin] = useState(true),
    [meaning, setMeaning] = useState(true);
  const [qi, setQi] = useLessonField(key, "qi", 0),
    [chosen, setChosen] = useLessonField<number | null>(key, "chosen", null),
    [checked, setChecked] = useLessonField(key, "checked", false),
    [score, setScore] = useLessonField(key, "score", 0),
    [done, setDone] = useLessonField(key, "done", false);
  const player = useRef<HTMLAudioElement | null>(null),
    heading = useRef<HTMLHeadingElement>(null);
  const readingCue = useReadingCue(player, playing, lessonTwoReadingCues);
  const quiz = [...questions, ...extra],
    q = quiz[qi];
  useEffect(() => {
    const c = new AbortController();
    fetch(endpoint, { signal: c.signal })
      .then((r) => (r.ok ? r.json() : []))
      .then((x) => {
        if (!c.signal.aborted && Array.isArray(x)) setAvailable(x);
      })
      .catch(() => {});
    fetch(endpoint + "?content=exercises", { signal: c.signal })
      .then((r) => (r.ok ? r.json() : null))
      .then((x) => {
        if (!c.signal.aborted && x) setSource(x);
      })
      .catch(() => {});
    return () => {
      c.abort();
      player.current?.pause();
    };
  }, []);
  function stop() {
    if (player.current) {
      player.current.onended = null;
      player.current.onerror = null;
      player.current.pause();
      player.current = null;
    }
    setPlaying(null);
    setStatus("");
  }
  function change(n: number) {
    stop();
    setWritingWord(null);
    setStatus("");
    setStep(n);
    requestAnimationFrame(() => heading.current?.focus());
  }
  async function speak(id: string, once = false) {
    const same = playing === id;
    stop();
    if (same && !once) return;
    if (!available.includes(id)) {
      setStatus("Bản thu gốc chưa có trên thiết bị.");
      return;
    }
    const a = new Audio(endpoint + "?clip=" + id);
    player.current = a;
    a.playbackRate = slow ? 0.75 : 1;
    a.preservesPitch = true;
    a.loop = loop && !once;
    setPlaying(id);
    setStatus("Đang phát…");
    a.onended = () => {
      if (player.current === a) {
        stop();
        setStatus("Đã phát xong.");
      }
    };
    a.onerror = () => {
      if (player.current === a) {
        stop();
        setStatus("Không phát được bản thu.");
      }
    };
    try {
      await a.play();
    } catch {
      if (player.current === a) {
        stop();
        setStatus("Không phát được bản thu.");
      }
    }
  }
  const charClip = (char: string) => "word-" + lessonTwoWords.findIndex((w) => w[0] === char);
  const canSpeakChar = (char: string) => available.includes(charClip(char));
  const speakChar = (char: string) => {
    if (canSpeakChar(char)) void speak(charClip(char));
  };
  const audio = (id: string, label: string, compact = false) =>
    available.includes(id) ? (
      <button
        type="button"
        aria-pressed={playing === id}
        aria-label={(playing === id ? "Dừng " : "Nghe ") + label.replace(/^Nghe\s+/, "")}
        onClick={() => speak(id)}
        className={
          button +
          (compact ? " size-11 shrink-0 self-start px-0" : "") +
          (playing === id
            ? " bg-blue-700 text-white border-blue-700 motion-safe:animate-pulse"
            : "")
        }
      >
        {playing === id ? (
          <Square aria-hidden="true" className="size-4" />
        ) : (
          <Volume2 aria-hidden="true" className="size-4" />
        )}
        {!compact && label}
      </button>
    ) : null;
  const cell = (id: string, label: string) => (
    <button
      key={id}
      disabled={!available.includes(id)}
      type="button"
      aria-label={(playing === id ? "Dừng " : "Nghe ") + label}
      aria-pressed={playing === id}
      onClick={() => speak(id)}
      className={`flex min-h-12 w-full items-center justify-center gap-1 rounded-md border p-2 text-sm font-semibold focus-visible:outline-2 disabled:opacity-60 motion-safe:active:scale-95 ${playing === id ? "border-blue-700 bg-blue-700 text-white motion-safe:animate-pulse" : "border-blue-200 bg-blue-50 text-blue-900 hover:bg-blue-100"}`}
    >
      {label}
      {playing === id ? (
        <Square aria-hidden="true" className="size-3" />
      ) : (
        <Volume2 aria-hidden="true" className="size-3 opacity-60" />
      )}
    </button>
  );
  const textDrill = (id: "neutral" | "half" | "contrast", items: string[]) => (
    <div className="space-y-2">
      {id === "neutral" ? (
        <p className="text-sm text-slate-600">
          Nghe âm tiết cuối đọc nhẹ và ngắn; đọc lại từng cụm.
        </p>
      ) : id === "half" ? (
        <p className="text-sm text-slate-600">
          Chú ý âm tiết thanh 3 ở đầu cụm: giữ giọng thấp, không kéo đuôi lên.
        </p>
      ) : (
        <p className="text-sm text-slate-600">
          Nghe lần lượt bốn cụm trên mỗi hàng để phân biệt âm gần nhau.
        </p>
      )}
      {Array.from({ length: Math.ceil(items.length / 4) }, (_, row) => (
        <div key={row} className="grid grid-cols-2 gap-2 rounded-lg bg-slate-50 p-2 sm:grid-cols-4">
          {items
            .slice(row * 4, row * 4 + 4)
            .map((v, i) => cell("drill-" + id + "-" + (row * 4 + i), v))}
        </div>
      ))}
    </div>
  );
  return (
    <div className="mx-auto max-w-5xl space-y-5 pb-8">
      <Link href="/learn/hanyu" className={button}>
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
        total={sections.length}
        label={sections[step]}
        done={done}
      />
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-7">
        {sections.map((s, i) => (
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
            className={button}
            aria-pressed={slow}
            onClick={() => {
              stop();
              setSlow((v) => !v);
            }}
          >
            {slow ? "Chậm 0,75×" : "Thường 1×"}
          </button>
          <button
            className={button}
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
          <>
            <div className="flex items-center justify-between gap-2">
              <h2 tabIndex={-1} ref={heading} className="text-xl font-semibold">
                课文 · Bài khóa đầy đủ
              </h2>
              {audio("reading", "Nghe cả bài khóa")}
            </div>
            <p className="text-sm text-slate-600">Hỏi thăm và nhận xét việc học tiếng Hán.</p>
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
                {audio("line-" + i, "câu " + (i + 1), true)}
              </div>
            ))}
          </>
        ) : step === 1 ? (
          <>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 tabIndex={-1} ref={heading} className="text-xl font-semibold">
                生词 · 14 từ mới
              </h2>
              {audio("words", "Nghe tất cả từ mới")}
            </div>
            <div className="divide-y divide-slate-200">
              {lessonTwoWords.map(([h, p, hv, type, m], i) => (
                <div key={h}>
                  <div
                    className={`flex flex-wrap items-center gap-2 sm:gap-3 rounded-md p-3 ${playing === "word-" + i ? "bg-blue-50" : ""}`}
                  >
                    <span className="w-6 shrink-0 text-xs text-slate-500">{i + 1}</span>
                    <span
                      lang="zh-Hans"
                      className="hanzi min-w-16 text-2xl font-semibold text-blue-700"
                    >
                      {h}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold">{p}</p>
                      <p className="text-xs text-blue-700">
                        {hv} · {type}
                      </p>
                      <p className="text-sm text-slate-600">{m}</p>
                    </div>
                    {audio("word-" + i, h, true)}
                    <button
                      type="button"
                      className={button + " shrink-0"}
                      aria-label={"Tập viết " + h}
                      aria-expanded={writingWord === i}
                      onClick={() => {
                        stop();
                        setWritingWord((v) => (v === i ? null : i));
                      }}
                    >
                      Viết
                    </button>
                  </div>
                  {writingWord === i && (
                    <VocabularyWriting
                      word={writingWords[i]}
                      onClose={() => {
                        stop();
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
        ) : step === 2 ? (
          <>
            <h2 ref={heading} tabIndex={-1} className="text-xl font-semibold">
              语音 · Ngữ âm
            </h2>
            <div className="space-y-3 rounded-xl border border-slate-200 p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-semibold">5 vận mẫu mũi · 韵母</h3>
                {audio("finals", "Nghe cả nhóm")}
              </div>
              <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
                {nasalFinals.map((v) => cell("final-" + v, v))}
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <p className="rounded bg-blue-50 p-3">
                  <strong>-n</strong> · an, en
                  <br />
                  Đầu lưỡi ở vùng lợi
                </p>
                <p className="rounded bg-emerald-50 p-3">
                  <strong>-ng</strong> · ang, eng, ong
                  <br />
                  Gốc lưỡi hướng về ngạc mềm
                </p>
              </div>
            </div>
            <div className="space-y-3 rounded-xl border border-slate-200 p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-semibold">49 âm tiết · 拼音</h3>
                {audio("combinations", "Nghe cả bảng")}
              </div>
              <PronunciationTable
                finals={nasalFinals}
                rows={nasalRows}
                playing={playing}
                onSpeak={speak}
                canSpeak={(id) => available.includes(id)}
                rowPrefix="row-"
                minWidth={440}
              />
            </div>
          </>
        ) : step === 3 ? (
          <>
            <h2 ref={heading} tabIndex={-1} className="text-xl font-semibold">
              注释 · Chú thích
            </h2>
            {lessonTwoNotes.map((n) => (
              <article key={n.title} className="space-y-2 rounded-lg border border-slate-200 p-4">
                <h3 className="font-semibold">{n.title}</h3>
                <p className="text-sm leading-6 text-slate-700">{n.text}</p>
                <p className="font-medium text-blue-800">{n.example}</p>
                <div className="flex flex-wrap gap-2">
                  {n.title === "Vận mẫu mũi"
                    ? nasalFinals.map((v) => <span key={v}>{audio("final-" + v, v)}</span>)
                    : n.title.includes("轻声")
                      ? [7, 6, 11, 13].map((i) => (
                          <span key={i}>{audio("word-" + i, lessonTwoWords[i][0])}</span>
                        ))
                      : [1, 5, 3].map((i) => (
                          <span key={i}>
                            {audio(
                              "drill-half-" + i,
                              ["hěn gāo", "hěn nán", "hěn dà", "hǎo ba", "nǐ hē", "nǐ lái"][i]
                            )}
                          </span>
                        ))}
                </div>
              </article>
            ))}
            <h3 className="text-lg font-semibold">Giải thích bổ sung của nunepaho</h3>
            <GrammarPattern
              title="Câu miêu tả · 汉语不太难"
              formula={[
                { text: "Chủ ngữ", role: "subject" },
                { text: "Phó từ", role: "adverb" },
                { text: "Tính từ", role: "adjective" },
              ]}
              example={[
                { text: "汉语", role: "subject" },
                { text: "不太", role: "adverb" },
                { text: "难。", role: "adjective" },
              ]}
              pinyin="Hànyǔ bú tài nán."
              meaning="Tiếng Hán không khó lắm."
            />
            {extraNotes.map((n) => (
              <article key={n.title} className="rounded-lg border border-slate-200 p-4">
                <h4 className="font-semibold">{n.title}</h4>
                <p className="mt-2 text-sm text-slate-700">{n.text}</p>
                <p className="mt-2 text-blue-800">{n.example}</p>
              </article>
            ))}
          </>
        ) : step === 4 ? (
          <>
            <h2 ref={heading} tabIndex={-1} className="text-xl font-semibold">
              练习 · 8 nhóm bài tập
            </h2>
            {exerciseGroups.map((g, i) => (
              <details
                key={g.id}
                open={i === 0 ? true : undefined}
                className="space-y-3 rounded-xl border border-slate-200 p-3 sm:p-4"
              >
                <summary className="cursor-pointer font-semibold">
                  {i + 1}. {g.title}
                </summary>
                <p className="text-sm text-slate-600">{g.description}</p>
                {i < 4 && audio("exercise-" + g.id, "Nghe cả nhóm")}
                {source && g.id === "tones" && (
                  <div className="space-y-3">
                    <p className="text-sm text-slate-600">
                      Nghe đủ bốn thanh theo từng hàng, rồi đọc từ ví dụ ở cột cuối. Không phải mọi
                      âm tiết trong bảng đều là từ có nghĩa.
                    </p>
                    <div className="overflow-x-auto">
                      <div className="min-w-[340px] space-y-2">
                        <div className="grid grid-cols-5 gap-1 text-center text-xs font-semibold text-slate-600">
                          {["Thanh 1", "Thanh 2", "Thanh 3", "Thanh 4", "Từ ví dụ"].map((x) => (
                            <span key={x}>{x}</span>
                          ))}
                        </div>
                        {source.tones.map((row, j) => (
                          <div
                            key={j}
                            className="grid grid-cols-5 items-center gap-1 rounded-md bg-slate-50 p-1"
                          >
                            {row.map((v, k) => cell("drill-tones-" + (j * 4 + k), v))}
                            <div className="flex flex-col items-center gap-1 text-center text-xs">
                              <span className="hanzi text-base font-semibold">
                                {j === 0 ? "他 / 她" : lessonTwoWords[source.toneWords[j]][0]}
                              </span>
                              <span>{lessonTwoWords[source.toneWords[j]][1]}</span>
                              {audio(
                                "word-" + source.toneWords[j],
                                "từ ví dụ " +
                                  (j === 0 ? "他 / 她" : lessonTwoWords[source.toneWords[j]][0]),
                                true
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
                {source && g.id === "neutral" && textDrill("neutral", source.neutral)}
                {source && g.id === "half" && textDrill("half", source.half)}
                {source && g.id === "contrast" && textDrill("contrast", source.contrast)}
                {source && g.id === "read" && (
                  <div className="space-y-4">
                    <p className="text-sm text-slate-600">
                      Đọc thành tiếng 10 từ/cụm từ, sau đó luyện ba đoạn hội thoại theo vai.
                    </p>
                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
                      {source.read.slice(0, 10).map((v, j) => (
                        <p
                          key={j}
                          lang="zh-Hans"
                          className="hanzi rounded-md bg-slate-50 p-3 text-center text-xl"
                        >
                          {v}
                        </p>
                      ))}
                    </div>
                    {Array.from({ length: 3 }, (_, j) => (
                      <div key={j} className="space-y-2 rounded-lg border border-slate-200 p-3">
                        <p className="text-xs font-semibold text-slate-500">Hội thoại {j + 1}</p>
                        {source.read.slice(10 + j * 2, 12 + j * 2).map((v) => (
                          <p key={v} lang="zh-Hans" className="hanzi text-xl">
                            {v}
                          </p>
                        ))}
                      </div>
                    ))}
                  </div>
                )}
                {source && g.id === "answer" && (
                  <div className="space-y-3">
                    <p className="text-sm text-slate-600">
                      Trả lời theo tình huống của bạn. Pinyin hoặc chữ Hán đều được.
                    </p>
                    {source.answer.map((v, j) => (
                      <OpenAnswer key={j} {...v} />
                    ))}
                  </div>
                )}
                {source && g.id === "complete" && (
                  <div className="space-y-3">
                    <p className="text-sm text-slate-600">
                      Đọc câu đáp của B và viết câu còn thiếu của A.
                    </p>
                    {source.complete.map((v, j) => (
                      <OpenAnswer key={j} {...v} context={"Viết lượt lời A"} />
                    ))}
                  </div>
                )}
                {g.id === "write" && (
                  <button type="button" className={primary} onClick={() => change(5)}>
                    Mở luyện viết 11 chữ <ArrowRight className="size-4" />
                  </button>
                )}
              </details>
            ))}
          </>
        ) : step === 5 ? (
          <>
            <h2 ref={heading} tabIndex={-1} className="text-xl font-semibold">
              Tập viết chữ Hán · 写汉字
            </h2>
            <LessonWriting
              characters={writingChars}
              words={writingWords}
              completed={written}
              onComplete={(c) => setWritten((v) => (v.includes(c) ? v : [...v, c]))}
              onSpeak={speakChar}
              canSpeak={canSpeakChar}
              onFinished={() => change(6)}
            />
          </>
        ) : (
          <>
            <h2 ref={heading} tabIndex={-1} className="text-xl font-semibold">
              Kiểm tra cuối bài
            </h2>
            {done ? (
              <>
                <p className="text-3xl font-bold text-blue-700">
                  {score}/{quiz.length}
                </p>
                <button
                  className={button}
                  onClick={() => {
                    setDone(false);
                    setQi(0);
                    setChosen(null);
                    setChecked(false);
                    setScore(0);
                  }}
                >
                  Làm lại
                </button>
                <Link className={primary} href="/learn/hanyu/3">
                  Bài tiếp theo
                </Link>
              </>
            ) : (
              <>
                <p className="text-xs font-semibold text-blue-700">
                  CÂU {qi + 1}/{quiz.length}
                </p>
                <h3 className="text-lg font-semibold">{q.prompt}</h3>
                <fieldset disabled={checked} className="space-y-2">
                  <legend className="sr-only">Chọn đáp án</legend>
                  {q.options.map((i) => (
                    <label
                      key={i}
                      className={`flex min-h-12 items-center gap-3 rounded-lg border p-3 ${checked && i === q.correct ? "border-emerald-600 bg-emerald-50" : checked && chosen === i ? "border-red-500 bg-red-50" : chosen === i ? "border-blue-600 bg-blue-50" : "border-slate-300"}`}
                    >
                      <input
                        type="radio"
                        name="l2answer"
                        checked={chosen === i}
                        onClick={() => {
                          if (chosen === i) void speak("word-" + i, true);
                        }}
                        onChange={() => {
                          setChosen(i);
                          void speak("word-" + i, true);
                        }}
                      />
                      <span lang="zh-Hans" className="hanzi flex-1 text-xl">
                        {lessonTwoWords[i][0]}
                      </span>
                      {playing === "word-" + i && (
                        <Volume2 className="size-4 motion-safe:animate-pulse text-blue-700" />
                      )}
                      {checked && i === q.correct && <Check className="size-5 text-emerald-700" />}
                    </label>
                  ))}
                </fieldset>
                {checked && (
                  <p role="status" className="rounded bg-slate-50 p-3 text-sm">
                    {chosen === q.correct ? "Chính xác!" : "Chưa đúng."}{" "}
                    {lessonTwoWords[q.correct][0]} · {lessonTwoWords[q.correct][1]} ·{" "}
                    {lessonTwoWords[q.correct][4]}
                  </p>
                )}
                <button
                  className={primary}
                  disabled={chosen === null}
                  onClick={() => {
                    stop();
                    if (!checked) {
                      setChecked(true);
                      if (chosen === q.correct) setScore((v) => v + 1);
                    } else if (qi === quiz.length - 1) setDone(true);
                    else {
                      setQi((v) => v + 1);
                      setChosen(null);
                      setChecked(false);
                    }
                  }}
                >
                  {checked
                    ? qi === quiz.length - 1
                      ? "Xem kết quả"
                      : "Câu tiếp theo"
                    : "Kiểm tra đáp án"}
                </button>
              </>
            )}
          </>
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
              <button className={button} onClick={() => change(step - 1)}>
                Quay lại
              </button>
            ) : (
              <span />
            )}
            <button className={primary} onClick={() => change(step + 1)}>
              Tiếp tục <ArrowRight className="size-4" />
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
