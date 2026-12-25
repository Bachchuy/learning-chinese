"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  Keyboard,
  PenTool,
  Headphones,
  Blocks,
  CheckCircle2,
  Lightbulb,
  Volume2,
  ArrowRight,
} from "lucide-react";
import {
  pilotLessons,
  modes,
  modeLabels,
  matchesWordPinyin,
  candidates,
  tasksFor,
  nextTask,
  orderedParts,
  type Mode,
  type WritingEvent,
  type PracticeLesson,
} from "@/core/curriculum/writing-studio";
import { matchesSentence } from "@/core/curriculum/active-learning";
import { useLessonField } from "./CurriculumProgress";
import { MemoryHanzi } from "./MemoryHanzi";
const icons = [Keyboard, Keyboard, PenTool, Headphones, Blocks],
  colors = [
    ["#FFF4E6", "#B45309"],
    ["#EEF6FF", "#1D4ED8"],
    ["#ECFFFF", "#0E7490"],
    ["#F2E8FF", "#7E22CE"],
    ["#ECFDF5", "#15803D"],
  ];
const btn =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-3 text-sm font-semibold focus-visible:outline-2 disabled:opacity-50";
const primary =
  "inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-blue-700 px-5 text-sm font-semibold text-white hover:bg-blue-800 focus-visible:outline-2 disabled:opacity-50";
function Workspace({ lesson }: { lesson: PracticeLesson }) {
  const scope = lesson.key + ":writing-studio:v1";
  const [mode, setMode] = useLessonField<Mode>(scope, "mode", "pinyin"),
    [events, setEvents] = useLessonField<WritingEvent[]>(scope, "events", []);
  const [positions, setPositions] = useLessonField<Partial<Record<Mode, string>>>(
      scope,
      "positions",
      {}
    ),
    [drafts, setDrafts] = useLessonField<Record<string, string>>(scope, "drafts", {}),
    [hints, setHints] = useLessonField<string[]>(scope, "hints", []);
  const [sequences, setSequences] = useLessonField<Record<string, number[]>>(
    scope,
    "sequences",
    {}
  );
  const ids = tasksFor(lesson, mode),
    suggest = nextTask(ids, events, mode),
    id = ids.includes(positions[mode] ?? "") ? positions[mode]! : suggest;
  const w = lesson.words.find((x) => x.id === id),
    sentence = lesson.sentences.find((x) => x.id === id),
    k = mode + ":" + id;
  const value = drafts[k] ?? "",
    selection = sequences[k] ?? [],
    hint = hints.includes(k),
    last = events.filter((e) => e.mode === mode && e.taskId === id).at(-1);
  const [audioState, setAudioState] = useState(""),
    [heard, setHeard] = useLessonField<string[]>(scope, "heard", []);
  const audio = useRef<HTMLAudioElement | null>(null);
  useEffect(
    () => () => {
      audio.current?.pause();
    },
    []
  );
  function stop() {
    audio.current?.pause();
    audio.current = null;
    setAudioState("");
  }
  function chooseMode(m: Mode) {
    stop();
    setMode(m);
  }
  function choose(id: string) {
    stop();
    setPositions((old) => ({ ...old, [mode]: id }));
  }
  function update(v: string) {
    setDrafts((old) => ({ ...old, [k]: v }));
  }
  function showHint() {
    setHints((old) => (old.includes(k) ? old : [...old, k]));
  }
  function record(ok: boolean, assisted = false) {
    if (!id) return;
    setPositions((old) => ({ ...old, [mode]: id }));
    setEvents((old) => [
      ...old,
      {
        id: crypto.randomUUID(),
        taskId: id,
        mode,
        result: ok ? (hint || assisted ? "assisted" : "independent") : "retry",
        at: Date.now(),
      },
    ]);
  }
  function play() {
    if (!w?.audio) return;
    stop();
    const a = new Audio(w.audio);
    audio.current = a;
    setAudioState("Đang phát…");
    a.onended = () => {
      if (audio.current === a) {
        setAudioState("Đã nghe bản thu.");
        setHeard((old) => (old.includes(k) ? old : [...old, k]));
      }
    };
    a.onerror = () => {
      if (audio.current === a) setAudioState("Bản thu chưa khả dụng trên thiết bị.");
    };
    void a.play().catch(() => {
      if (audio.current === a) setAudioState("Không phát được bản thu.");
    });
  }
  const answer = mode === "pinyin" ? w?.pinyin : mode === "ordering" ? sentence?.hanzi : w?.hanzi;
  const canCheck =
    mode === "ordering"
      ? !!sentence && selection.length === sentence.parts.length
      : !!value.trim() && (mode !== "dictation" || heard.includes(k));
  const wrong = last?.result === "retry",
    done = ids.filter((i) =>
      events.some((e) => e.mode === mode && e.taskId === i && e.result !== "retry")
    ).length;
  const next = ids[(Math.max(0, ids.indexOf(id ?? "")) + 1) % Math.max(ids.length, 1)];
  const ime =
    mode === "typing" || mode === "dictation"
      ? candidates(value, pilotLessons.flatMap((l) => l.words).concat(lesson.words))
      : [];
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
        {modes.map((m, i) => {
          const Icon = icons[i];
          return (
            <button
              key={m}
              aria-pressed={mode === m}
              onClick={() => chooseMode(m)}
              className={
                "min-h-16 rounded-xl border p-3 text-left focus-visible:outline-2 " +
                (mode === m ? "border-slate-500" : "border-slate-200")
              }
              style={{ background: colors[i][0], color: colors[i][1] }}
            >
              <Icon className="mb-1 size-5" />
              <span className="text-sm font-semibold">{modeLabels[m]}</span>
            </button>
          );
        })}
      </div>
      <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-xl font-bold">{modeLabels[mode]}</h2>
          <p className="text-sm text-slate-600">
            {done}/{ids.length} nhiệm vụ đã thực hành
          </p>
        </div>
        <div className="mb-4 h-2 rounded-full bg-slate-100">
          <div
            className="h-2 rounded-full bg-blue-700"
            style={{ width: (ids.length ? (100 * done) / ids.length : 0) + "%" }}
          />
        </div>
        {!id ? (
          <p>Chưa có dữ liệu phù hợp cho kỹ năng này.</p>
        ) : (
          <div key={k} className="space-y-4">
            {mode === "pinyin" && w && (
              <div className="rounded-2xl bg-amber-50 p-5 text-center">
                <p className="hanzi text-5xl font-bold text-amber-800" lang="zh-Hans">
                  {w.hanzi}
                </p>
                <p>{w.meaning}</p>
              </div>
            )}
            {mode === "typing" && w && (
              <div className="rounded-2xl bg-blue-50 p-4">
                <p className="text-2xl font-semibold text-blue-800">{w.pinyin}</p>
                <p>{w.meaning}</p>
              </div>
            )}
            {mode === "handwriting" && w && (
              <>
                <p className="text-lg font-semibold">Viết chữ: {w.meaning}</p>
                <p className="text-slate-600">{w.pinyin}</p>
                <MemoryHanzi
                  key={k}
                  character={w.hanzi}
                  onResult={(assisted) => {
                    if (assisted) showHint();
                    record(true, assisted);
                  }}
                />
              </>
            )}
            {mode === "dictation" && (
              <>
                <p>Nghe bản thu rồi nhập chữ Hán. Không hiện chữ hoặc nghĩa trước.</p>
                <button className={btn} onClick={play}>
                  <Volume2 className="size-4" />
                  Nghe từ
                </button>
                <p role="status" className="text-sm text-slate-600">
                  {audioState}
                </p>
              </>
            )}
            {mode === "ordering" && sentence && (
              <>
                <p>{sentence.meaning}</p>
                <div className="flex min-h-16 flex-wrap gap-2 rounded-xl border border-dashed border-slate-400 p-3">
                  {selection.map((n, i) => (
                    <button
                      key={n}
                      className={btn + " hanzi text-lg"}
                      onClick={() =>
                        setSequences((old) => ({
                          ...old,
                          [k]: selection.filter((_, j) => j !== i),
                        }))
                      }
                    >
                      {sentence.parts[n]}
                    </button>
                  ))}
                </div>
                <div className="flex flex-wrap gap-2">
                  {sentence.parts
                    .map((_, i) => sentence.parts.length - 1 - i)
                    .map((n) => (
                      <button
                        key={n}
                        disabled={selection.includes(n)}
                        className={btn + " hanzi text-xl text-violet-800"}
                        onClick={() => setSequences((old) => ({ ...old, [k]: [...selection, n] }))}
                      >
                        {sentence.parts[n]}
                      </button>
                    ))}
                </div>
                <button
                  className={btn}
                  onClick={() => setSequences((old) => ({ ...old, [k]: [] }))}
                >
                  Làm lại
                </button>
              </>
            )}
            {mode !== "handwriting" && mode !== "ordering" && (
              <>
                <label className="block text-sm font-semibold">
                  {mode === "pinyin"
                    ? "Pinyin có thanh điệu"
                    : "Chữ Hán (hoặc nhập Pinyin để chọn)"}
                  <input
                    aria-label="Câu trả lời"
                    className="mt-2 min-h-12 w-full rounded-xl border border-slate-300 px-3 text-lg focus-visible:outline-2"
                    value={value}
                    autoComplete="off"
                    spellCheck={false}
                    onChange={(e) => update(e.target.value)}
                  />
                </label>
                {mode === "pinyin" && (
                  <div className="flex flex-wrap gap-1">
                    {["1", "2", "3", "4", "5", "ü"].map((c) => (
                      <button className={btn} key={c} onClick={() => update(value + c)}>
                        {c}
                      </button>
                    ))}
                  </div>
                )}
                {ime.length > 0 && (
                  <div className="flex flex-wrap gap-2" aria-label="Ứng viên chữ Hán">
                    {ime.map((c) => (
                      <button
                        key={c.hanzi}
                        className={btn + " hanzi text-xl"}
                        onClick={() => update(c.hanzi)}
                      >
                        {c.hanzi}
                      </button>
                    ))}
                  </div>
                )}
              </>
            )}
            {mode !== "handwriting" && (
              <div className="flex flex-wrap gap-2">
                <button
                  className={primary}
                  disabled={!canCheck}
                  onClick={() =>
                    record(
                      mode === "pinyin"
                        ? !!w && matchesWordPinyin(value, w.syllables)
                        : mode === "ordering"
                          ? !!sentence && orderedParts(sentence.parts, selection)
                          : !!w && matchesSentence(value, w.hanzi)
                    )
                  }
                >
                  Kiểm tra
                </button>
                <button className={btn} onClick={showHint}>
                  <Lightbulb className="size-4" />
                  Gợi ý
                </button>
              </div>
            )}
            {hint && answer && (
              <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-900">
                Mẫu: {answer} · Lượt luyện có hỗ trợ.
              </p>
            )}
            {last && (
              <div
                role="status"
                className={
                  "flex items-center gap-2 rounded-xl p-3 text-sm " +
                  (wrong
                    ? "bg-amber-50 text-amber-900"
                    : last.result === "independent"
                      ? "bg-emerald-50 text-emerald-800"
                      : "bg-slate-100 text-slate-700")
                }
              >
                {!wrong && <CheckCircle2 className="size-5" />}
                {wrong
                  ? "Chưa khớp, hãy thử lại."
                  : last.result === "independent"
                    ? "Đã khớp đáp án không dùng gợi ý."
                    : "Đã khớp đáp án có hỗ trợ."}
              </div>
            )}
            <div className="flex flex-wrap gap-2 border-t border-slate-200 pt-3">
              <button className={btn} onClick={() => next && choose(next)}>
                Nhiệm vụ tiếp theo <ArrowRight className="size-4" />
              </button>
              {suggest && suggest !== id && (
                <button className={btn} onClick={() => choose(suggest)}>
                  Luyện mục đề xuất
                </button>
              )}
            </div>
          </div>
        )}
      </div>
      <p className="text-xs text-slate-600">
        Bộ gõ giới hạn từ vựng hai bài thử nghiệm; luyện câu là đối chiếu cấu trúc mục tiêu. Tiến độ
        cục bộ theo tài khoản, chưa đồng bộ đa thiết bị. Âm thanh nguồn chỉ khả dụng ở môi trường có
        quyền truy cập. Chính tả từ đơn loại bỏ các từ đồng âm đã biết trong vốn từ thử nghiệm.
      </p>
    </div>
  );
}
export function WritingStudio() {
  const [lessonKey, setLessonKey] = useLessonField("writing-studio", "lesson", pilotLessons[0].key);
  const lesson = pilotLessons.find((l) => l.key === lessonKey) ?? pilotLessons[0];
  return (
    <div className="mx-auto max-w-4xl space-y-5 pb-8">
      <Link href="/learn/studio" className="text-sm font-semibold text-blue-700">
        ← Active Learning Studio
      </Link>
      <header>
        <p className="text-xs font-bold tracking-widest text-amber-800">写 · HYBRID WRITING</p>
        <h1 className="mt-2 text-3xl font-bold">Viết để nhớ, viết để dùng</h1>
        <p className="mt-2 text-sm text-slate-600">
          Hình – âm – nghĩa · Luyện tập bổ trợ theo bài.
        </p>
      </header>
      <label className="block text-sm font-semibold">
        Bài đang luyện
        <select
          className="mt-2 min-h-12 w-full rounded-xl border border-slate-300 bg-white px-3"
          value={lesson.key}
          onChange={(e) => setLessonKey(e.target.value)}
        >
          {pilotLessons.map((l) => (
            <option key={l.key} value={l.key}>
              {l.title}
            </option>
          ))}
        </select>
      </label>
      <Workspace key={lesson.key} lesson={lesson} />
    </div>
  );
}
