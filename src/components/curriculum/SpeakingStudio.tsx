"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Mic, Volume2, MessagesSquare, AudioLines, Lightbulb, ArrowRight } from "lucide-react";
import {
  dialogue,
  nextTurn,
  toneWords,
  type Role,
  type SpeakingEvent,
} from "@/core/curriculum/speaking-studio";
import { useLessonField } from "./CurriculumProgress";
import { StudioRecorder } from "./StudioRecorder";
import { SpeechContentCheck } from "./SpeechContentCheck";
import { KaraokeReading, useReadingCue } from "./KaraokeReading";
import { lessonTwoReadingCues, lessonTwoReadingTokens } from "@/core/curriculum/karaoke";
const scope = "hanyu/v1: speaking-studio:v1",
  endpoint = "/api/local-textbook-audio/hanyu/v1/l2";
const btn =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-3 text-sm font-semibold focus-visible:outline-2 disabled:opacity-50";
const primary =
  "inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-emerald-700 px-4 text-sm font-semibold text-white focus-visible:outline-2 disabled:opacity-50";
function Roleplay() {
  const [role, setRole] = useLessonField<Role>(scope, "role", "B"),
    [positions, setPositions] = useLessonField<Record<Role, number>>(scope, "positions", {
      A: 0,
      B: 0,
    });
  const [events, setEvents] = useLessonField<SpeakingEvent[]>(scope, "events", []),
    [hints, setHints] = useLessonField<string[]>(scope, "hints", []);
  const turn = Math.max(0, Math.min(dialogue.length, positions[role] ?? 0)),
    line = dialogue[turn],
    mine = line?.role === role,
    hint = hints.includes(role + ":" + line?.id);
  const [playing, setPlaying] = useState<string | null>(null),
    [error, setError] = useState(""),
    [available, setAvailable] = useState<string[]>([]),
    [tool, setTool] = useState<"record" | "asr">("record");
  const audio = useRef<HTMLAudioElement | null>(null),
    cue = useReadingCue(audio, playing, lessonTwoReadingCues);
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
      audio.current?.pause();
    };
  }, []);
  function stop() {
    audio.current?.pause();
    audio.current = null;
    setPlaying(null);
  }
  function advance() {
    stop();
    setError("");
    setTool("record");
    setPositions((p) => ({ ...p, [role]: nextTurn(turn) }));
  }
  function record(kind: SpeakingEvent["kind"]) {
    if (!line || !mine) return;
    setEvents((old) => [
      ...old,
      { id: crypto.randomUUID(), line: line.id, role, kind, hint, at: Date.now() },
    ]);
  }
  function listen() {
    if (!line) return;
    if (playing) {
      stop();
      return;
    }
    setError("");
    const a = new Audio(endpoint + "?clip=" + line.id);
    audio.current = a;
    setPlaying(line.id);
    a.onended = () => {
      if (audio.current === a) stop();
    };
    a.onerror = () => {
      if (audio.current === a) {
        stop();
        setError("Không phát được bản thu nguồn.");
      }
    };
    void a.play().catch(() => {
      if (audio.current === a) {
        stop();
        setError("Không phát được bản thu nguồn.");
      }
    });
  }
  const reviewed =
    events.filter((e) => e.role === role && e.line === line?.id && e.kind !== "skipped").length > 0;
  const completed = new Set(
    events.filter((e) => e.role === role && e.kind !== "skipped").map((e) => e.line)
  ).size;
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-sm font-semibold">Vai của bạn:</span>
        {(["A", "B"] as const).map((r) => (
          <button
            key={r}
            aria-pressed={role === r}
            className={
              btn + (role === r ? " border-emerald-600 bg-emerald-50 text-emerald-900" : "")
            }
            onClick={() => {
              stop();
              setError("");
              setTool("record");
              setRole(r);
            }}
          >
            Vai {r}
          </button>
        ))}
        <span className="ml-auto text-xs text-slate-600">{completed}/2 lượt đã thực hành</span>
      </div>
      <div className="rounded-xl bg-emerald-50 p-3 text-sm font-semibold text-emerald-900">
        Hội thoại bài 2 · Lượt {Math.min(turn + 1, 4)}/4
      </div>
      {dialogue.slice(0, turn).map((l) => (
        <div
          key={l.id}
          className={
            "rounded-xl p-3 " + (l.role === role ? "bg-emerald-50 ml-6" : "bg-slate-100 mr-6")
          }
        >
          <span className="text-xs text-slate-600">
            {l.role === role ? "Câu mẫu của vai bạn" : "Bạn học"} · {l.role}
          </span>
          <p lang="zh-Hans" className="hanzi text-2xl">
            {l.hanzi}
          </p>
          <p className="text-sm text-slate-600">{l.pinyin}</p>
        </div>
      ))}
      {!line ? (
        <div className="space-y-3 rounded-xl border border-emerald-200 p-4">
          <h2 className="text-lg font-bold">Đã đến cuối hội thoại</h2>
          <p className="text-sm">
            Đã thực hành {completed}/2 lượt của vai {role}. Đây là lịch sử luyện tập, không phải
            chứng nhận phát âm đúng.
          </p>
          <button className={btn} onClick={() => setPositions((p) => ({ ...p, [role]: 0 }))}>
            Luyện lại hội thoại
          </button>
        </div>
      ) : (
        <div
          key={role + ":" + line.id}
          className="space-y-3 rounded-2xl border border-emerald-200 p-4"
        >
          <p className="text-xs font-bold text-emerald-800">
            {mine ? "ĐẾN LƯỢT BẠN" : "LƯỢT CỦA BẠN HỌC"}
          </p>
          {(!mine || hint) && (
            <>
              <KaraokeReading
                tokens={lessonTwoReadingTokens[line.index]}
                cue={cue}
                line={line.index}
                showPinyin
              />
              <p className="text-sm text-slate-600">{line.meaning}</p>
              <button className={btn} disabled={!available.includes(line.id)} onClick={listen}>
                <Volume2 className="size-4" />
                {playing ? "Dừng" : "Nghe lời thoại"}
              </button>
              {!available.includes(line.id) && (
                <p className="text-xs text-slate-600">Chưa có audio nguồn trên thiết bị.</p>
              )}
            </>
          )}
          {error && <p role="alert">{error}</p>}
          {mine ? (
            <>
              <p className="text-lg font-semibold">Hãy nói: {line.meaning}</p>
              <button
                className={btn}
                disabled={hint}
                onClick={() => setHints((h) => [...h, role + ":" + line.id])}
              >
                <Lightbulb className="size-4" />
                Hiện câu mẫu
              </button>
              <div className="flex flex-wrap gap-2">
                <button
                  className={btn}
                  aria-pressed={tool === "record"}
                  onClick={() => {
                    stop();
                    setTool("record");
                  }}
                >
                  Thu âm cục bộ
                </button>
                <button
                  className={btn}
                  aria-pressed={tool === "asr"}
                  onClick={() => {
                    stop();
                    setTool("asr");
                  }}
                >
                  Nhận dạng nội dung
                </button>
              </div>
              {tool === "record" ? (
                <StudioRecorder onBeforeCapture={stop} onReview={() => record("self-review")} />
              ) : (
                <SpeechContentCheck
                  onBeforeCapture={stop}
                  target={line.hanzi}
                  onResult={(r) => record(r === "match" ? "content-match" : "content-different")}
                />
              )}
              <div className="flex flex-wrap gap-2">
                <button className={primary} disabled={!reviewed} onClick={advance}>
                  Lượt tiếp theo <ArrowRight className="size-4" />
                </button>
                <button
                  className={btn}
                  onClick={() => {
                    record("skipped");
                    advance();
                  }}
                >
                  Luyện sau
                </button>
              </div>
            </>
          ) : (
            <button className={primary} onClick={advance}>
              Đến lượt tôi <ArrowRight className="size-4" />
            </button>
          )}
        </div>
      )}
    </div>
  );
}
function Tones() {
  const [index, setIndex] = useLessonField(scope, "toneIndex", 0),
    w = toneWords[index] ?? toneWords[0];
  const [reviewed, setReviewed] = useLessonField<number[]>(scope, "toneReviewed", []);
  const src = "/api/local-textbook-audio/hanyu/v1/l1?clip=" + w.clip;
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-4 gap-2">
        {toneWords.map((t, i) => (
          <button
            key={t.hanzi}
            aria-pressed={i === index}
            className={
              "rounded-xl border p-3 text-center " +
              (i === index ? "border-violet-500 bg-violet-100" : "border-slate-200 bg-white")
            }
            onClick={() => setIndex(i)}
          >
            <span className="hanzi block text-2xl font-bold text-violet-800">{t.hanzi}</span>
            <span className="text-xs">{t.pinyin}</span>
          </button>
        ))}
      </div>
      <div className="rounded-xl bg-violet-50 p-4 text-center">
        <p lang="zh-Hans" className="hanzi text-5xl font-bold text-violet-800">
          {w.hanzi}
        </p>
        <p className="text-xl font-semibold">
          {w.pinyin} · Thanh {w.tone}
        </p>
        <p className="text-sm">{w.meaning}</p>
      </div>
      <p className="text-sm">
        Nghe mẫu nếu có, đọc một âm tiết, nghe lại và xem đường cao độ. Thanh 3 trong lời nói liên
        tục có thể khác cách đọc riêng.
      </p>
      <audio
        key={src}
        controls
        src={src}
        preload="none"
        className="w-full"
        aria-label="Bản thu mẫu"
      />
      <StudioRecorder
        key={w.hanzi}
        guidedReference={src}
        pitchReference={src}
        maxSeconds={8}
        onBeforeCapture={() =>
          document.querySelector<HTMLAudioElement>('audio[aria-label="Bản thu mẫu"]')?.pause()
        }
        onReview={() => setReviewed((old) => (old.includes(w.tone) ? old : [...old, w.tone]))}
        reviewFocus="Tự nghe đối chiếu. Đồ thị chỉ hỗ trợ quan sát, không phải điểm phát âm."
      />
      <p className="text-xs text-slate-600">
        {reviewed.length}/4 thanh đã tự nghe lại. Đồ thị không phải điểm số.
      </p>
    </div>
  );
}
export function SpeakingStudio() {
  const [mode, setMode] = useLessonField<"dialogue" | "tones">(scope, "mode", "dialogue");
  return (
    <div className="mx-auto max-w-3xl space-y-5 pb-8">
      <Link href="/learn/studio" className="text-sm font-semibold text-blue-700">
        ← Active Learning Studio
      </Link>
      <header>
        <p className="flex items-center gap-2 text-xs font-bold tracking-widest text-emerald-800">
          <Mic className="size-4" /> 说 · SPEAKING STUDIO
        </p>
        <h1 className="mt-2 text-3xl font-bold">Nói để giao tiếp</h1>
        <p className="mt-2 text-sm text-slate-600">Nghe mẫu, nói thành lời và tự đối chiếu.</p>
      </header>
      <div className="grid grid-cols-2 gap-2">
        <button
          aria-pressed={mode === "dialogue"}
          onClick={() => setMode("dialogue")}
          className="min-h-16 rounded-xl bg-emerald-50 p-3 text-left font-semibold text-emerald-900"
        >
          <MessagesSquare className="mb-1 size-5" />
          Hội thoại theo vai
        </button>
        <button
          aria-pressed={mode === "tones"}
          onClick={() => setMode("tones")}
          className="min-h-16 rounded-xl bg-violet-50 p-3 text-left font-semibold text-violet-900"
        >
          <AudioLines className="mb-1 size-5" />
          Luyện thanh điệu
        </button>
      </div>
      <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-4 sm:p-6">
        {mode === "dialogue" ? <Roleplay /> : <Tones />}
      </section>
      <p className="text-xs leading-5 text-slate-600">
        Bản thử nghiệm từ giáo trình quyển 1. Tiến độ lưu cục bộ theo tài khoản. Không có AI chấm
        điểm, không gửi bản thu lên máy chủ nunepaho.
      </p>
    </div>
  );
}
