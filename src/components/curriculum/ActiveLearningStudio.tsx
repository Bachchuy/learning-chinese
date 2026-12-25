"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  Headphones,
  Brain,
  Pencil,
  Lightbulb,
  MessagesSquare,
  CheckCircle2,
  RefreshCw,
  Volume2,
} from "lucide-react";
import {
  phases,
  tasks,
  evidence,
  recommend,
  matchesPinyin,
  matchesSentence,
  type Phase,
  type Attempt,
  type Task,
  type Outcome,
} from "@/core/curriculum/active-learning";
import { useLessonField } from "./CurriculumProgress";
import { KaraokeReading, useReadingCue } from "./KaraokeReading";
import { lessonTwoReadingCues, lessonTwoReadingTokens } from "@/core/curriculum/karaoke";
import { lessonTwoReading } from "@/core/curriculum/lesson-two";
import { MemoryHanzi } from "./MemoryHanzi";
import { StudioRecorder } from "./StudioRecorder";
const icons = [Headphones, Brain, Pencil, Lightbulb, MessagesSquare, CheckCircle2, RefreshCw];
const key = "hanyu/v1/l2:active-learning";
const btn =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-3 text-sm font-semibold focus-visible:outline-2 disabled:opacity-50";
const primary =
  "inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-blue-700 px-5 text-sm font-semibold text-white hover:bg-blue-800 focus-visible:outline-2 disabled:opacity-50";
const endpoint = "/api/local-textbook-audio/hanyu/v1/l2";
export function ActiveLearningStudio() {
  const [phase, setPhase] = useLessonField<Phase>(key, "phase", "perceive"),
    [attempts, setAttempts] = useLessonField<Attempt[]>(key, "attempts", []);
  const [draft, setDraft] = useLessonField<Record<string, string>>(key, "drafts", {}),
    [hints, setHints] = useLessonField<string[]>(key, "hints", []);
  const [mode, setMode] = useState<"pinyin" | "typing">("pinyin"),
    [playing, setPlaying] = useState<string | null>(null),
    [available, setAvailable] = useState<string[]>([]),
    [err, setErr] = useState("");
  const player = useRef<HTMLAudioElement | null>(null),
    cue = useReadingCue(player, playing, lessonTwoReadingCues);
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
  }, []);
  const rows = evidence(attempts),
    next = recommend(attempts),
    idx = Math.max(
      0,
      phases.findIndex((p) => p[0] === phase)
    ),
    stage = phases[idx];
  function stop() {
    player.current?.pause();
    player.current = null;
    setPlaying(null);
  }
  function go(p: Phase) {
    stop();
    setPhase(p);
  }
  function record(task: Task, outcome: Outcome) {
    setAttempts((old) => [...old, { id: crypto.randomUUID(), task, outcome, at: Date.now() }]);
  }
  function setValue(id: Task, v: string) {
    setDraft((old) => ({ ...old, [id]: v }));
  }
  function showHint(id: Task) {
    setHints((old) => (old.includes(id) ? old : [...old, id]));
  }
  function assess(id: Task, ok: boolean) {
    record(id, ok ? (hints.includes(id) ? "assisted" : "independent") : "retry");
  }
  function audio() {
    if (playing) {
      stop();
      return;
    }
    setErr("");
    const a = new Audio(endpoint + "?clip=reading");
    player.current = a;
    setPlaying("reading");
    a.onended = () => {
      if (player.current === a) stop();
    };
    a.onerror = () => {
      if (player.current === a) {
        stop();
        setErr("Không phát được audio.");
      }
    };
    void a.play().catch(() => {
      if (player.current === a) {
        stop();
        setErr("Không phát được audio.");
      }
    });
  }
  function feedback(id: Task) {
    const r = rows.find((x) => x.id === id)?.latest;
    return r ? (
      <p role="status" className="rounded-xl bg-slate-100 p-3 text-sm text-slate-800">
        {r === "independent"
          ? "Chính xác, không dùng gợi ý."
          : r === "assisted"
            ? "Hoàn thành có hỗ trợ."
            : r === "retry"
              ? "Chưa khớp, hãy thử lại."
              : "Đã ghi nhận tự đánh giá."}
      </p>
    ) : null;
  }
  function field(id: Task, label: string) {
    return (
      <label className="block space-y-2 text-sm font-semibold">
        {label}
        <input
          className="min-h-12 w-full rounded-xl border border-slate-300 px-3 text-lg focus-visible:outline-2"
          value={draft[id] ?? ""}
          onChange={(e) => setValue(id, e.target.value)}
          autoComplete="off"
          spellCheck={false}
        />
      </label>
    );
  }
  function actions(id: Task, answer: string, ok: () => boolean) {
    return (
      <>
        <div className="flex flex-wrap gap-2">
          <button
            className={primary}
            disabled={!draft[id]?.trim()}
            onClick={() => assess(id, ok())}
          >
            Kiểm tra
          </button>
          <button className={btn} onClick={() => showHint(id)}>
            Gợi ý
          </button>
        </div>
        {hints.includes(id) && <p className="text-sm">Đáp án mẫu: {answer}</p>}
        {feedback(id)}
      </>
    );
  }
  return (
    <div className="mx-auto max-w-5xl space-y-5 pb-8">
      <Link href="/learn/hanyu/2" className="text-sm font-semibold text-blue-700">
        ← Quay lại bài khóa
      </Link>
      <header className="space-y-2">
        <p className="text-xs font-bold tracking-widest text-blue-700">
          ACTIVE LEARNING · QUYỂN 1 / BÀI 2
        </p>
        <h1 className="text-3xl font-bold sm:text-4xl">Học để sử dụng</h1>
        <p className="text-slate-600">汉语不太难 · Phòng thực hành bổ trợ</p>
        <Link
          href="/learn/studio/writing"
          className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-amber-50 px-4 text-sm font-semibold text-amber-900 focus-visible:outline-2"
        >
          <Pencil className="size-4" /> Writing Studio · 5 cách luyện viết
        </Link>
        <Link
          href="/learn/studio/speaking"
          className="ml-2 inline-flex min-h-11 items-center gap-2 rounded-xl bg-emerald-50 px-4 text-sm font-semibold text-emerald-900 focus-visible:outline-2"
        >
          <MessagesSquare className="size-4" /> Speaking Studio · Hội thoại và thanh điệu
        </Link>
        <p className="text-sm text-slate-600">
          {rows.filter((x) => x.latest !== null && x.latest !== "retry").length}/{tasks.length}{" "}
          nhiệm vụ đã thực hành · {rows.filter((x) => x.independent).length} đạt không gợi ý · Tiến
          độ trên thiết bị
        </p>
      </header>
      <div className="grid gap-4 md:grid-cols-[240px_minmax(0,1fr)]">
        <nav
          aria-label="Chu trình học"
          className="space-y-1 rounded-2xl border border-slate-200 bg-white p-3"
        >
          {phases.map((p, i) => {
            const Icon = icons[i];
            return (
              <button
                key={p[0]}
                aria-current={stage[0] === p[0] ? "step" : undefined}
                onClick={() => go(p[0])}
                className="flex min-h-12 w-full items-center gap-3 rounded-xl p-2 text-left focus-visible:outline-2"
                style={{ background: stage[0] === p[0] ? p[3] : "transparent" }}
              >
                <span
                  className="flex size-11 shrink-0 items-center justify-center rounded-xl"
                  style={{ background: p[3], color: p[4] }}
                >
                  <Icon className="size-5" />
                </span>
                <span className="flex-1 text-sm font-semibold" style={{ color: p[4] }}>
                  {p[1]}
                  <span className="block text-xs font-normal text-slate-600">{p[2]}</span>
                </span>
                {rows
                  .filter((r) => r.phase === p[0])
                  .every((r) => r.latest !== null && r.latest !== "retry") && (
                  <CheckCircle2 className="size-4 text-emerald-700" aria-label="Đã thực hành" />
                )}
              </button>
            );
          })}
        </nav>
        <section className="min-w-0 space-y-4 rounded-2xl border border-slate-200 bg-white p-4 sm:p-6">
          <div className="rounded-xl p-3" style={{ background: stage[3], color: stage[4] }}>
            <p className="text-xs font-semibold">GIAI ĐOẠN {idx + 1}/7</p>
            <h2 className="text-xl font-bold">
              {stage[1]} · {stage[2]}
            </h2>
          </div>
          {phase === "perceive" && (
            <>
              <p>Nghe và đọc theo chữ Hán, Pinyin đồng bộ.</p>
              <button className={btn} disabled={!available.includes("reading")} onClick={audio}>
                <Volume2 className="size-4" />
                {playing ? "Dừng" : "Nghe cả bài"}
              </button>
              {!available.includes("reading") && (
                <p className="text-xs">Chưa có audio trên thiết bị.</p>
              )}
              {err && <p role="alert">{err}</p>}
              {lessonTwoReading.map(([role, , , m], i) => (
                <div key={i} className="rounded-xl border border-slate-200 p-3">
                  <p className="text-xs font-semibold text-blue-700">Vai {role}</p>
                  <KaraokeReading
                    tokens={lessonTwoReadingTokens[i]}
                    cue={cue}
                    line={i}
                    showPinyin
                  />
                  <p className="text-sm text-slate-600">{m}</p>
                </div>
              ))}
              <button className={primary} onClick={() => record("reading", "self-review")}>
                Đã đọc và tự hiểu nội dung
              </button>
            </>
          )}
          {phase === "understand" && (
            <>
              <p>他 và 她 đều đọc tā, nhưng khác nghĩa: anh ấy / cô ấy. Chọn chữ chỉ cô ấy.</p>
              <div className="flex gap-2">
                {["他", "她"].map((h) => (
                  <button
                    key={h}
                    className={btn + " hanzi text-2xl"}
                    onClick={() => record("analysis", h === "她" ? "assisted" : "retry")}
                  >
                    {h}
                  </button>
                ))}
              </div>
              {feedback("analysis")}
            </>
          )}
          {phase === "practice" && (
            <>
              <div className="flex flex-wrap gap-2">
                <button
                  className={btn}
                  aria-pressed={mode === "pinyin"}
                  onClick={() => setMode("pinyin")}
                >
                  Nhập Pinyin
                </button>
                <button
                  className={btn}
                  aria-pressed={mode === "typing"}
                  onClick={() => setMode("typing")}
                >
                  Chọn Hán tự
                </button>
              </div>
              {mode === "pinyin" ? (
                <>
                  <div className="rounded-xl bg-amber-50 p-5 text-center">
                    <p className="hanzi text-5xl font-bold text-amber-800">忙</p>
                    <p>Bận</p>
                  </div>
                  {field("pinyin", "Nhập Pinyin có thanh điệu")}
                  {actions("pinyin", "máng / mang2", () =>
                    matchesPinyin(draft.pinyin ?? "", "máng")
                  )}
                </>
              ) : (
                <>
                  <p>Nhập Hán tự tương ứng hàn yǔ · tiếng Hán. Gõ hanyu để chọn chữ.</p>
                  {field("typing", "Hán tự hoặc Pinyin")}
                  {/^han\s?yu$/i.test((draft.typing ?? "").trim()) && (
                    <div className="flex gap-2">
                      {["汉语", "韩语"].map((h) => (
                        <button className={btn} key={h} onClick={() => setValue("typing", h)}>
                          {h}
                        </button>
                      ))}
                    </div>
                  )}
                  {actions("typing", "汉语", () => matchesSentence(draft.typing ?? "", "汉语"))}
                  <p className="text-xs">Bộ gõ thử nghiệm chỉ hỗ trợ từ của nhiệm vụ này.</p>
                </>
              )}
            </>
          )}
          {phase === "retrieve" && (
            <>
              <p>Viết chữ có nghĩa “bận” · máng.</p>
              <MemoryHanzi
                character="忙"
                onResult={(assisted) =>
                  record("handwriting", assisted ? "assisted" : "independent")
                }
              />
              {feedback("handwriting")}
            </>
          )}
          {phase === "apply" && (
            <>
              <div className="rounded-xl bg-emerald-50 p-4">
                <p className="hanzi text-3xl font-bold text-emerald-800">你忙吗？</p>
                <p>Nǐ máng ma? · Bạn có bận không?</p>
              </div>
              <p>Trả lời bằng tiếng Trung, rồi nghe lại.</p>
              <StudioRecorder onReview={() => record("speaking", "self-review")} />
              <p className="text-xs">Có thể bỏ qua microphone và luyện sau.</p>
              <hr />
              <p>Viết lại câu “Tiếng Hán không khó lắm”.</p>
              {field("sentence", "Câu tiếng Trung")}
              {actions("sentence", "汉语不太难。", () =>
                matchesSentence(draft.sentence ?? "", "汉语不太难")
              )}
              <p className="text-xs">Bài tái tạo câu mục tiêu, không phải chấm bài viết mở.</p>
            </>
          )}
          {phase === "feedback" && (
            <>
              <p>Nhìn lại lịch sử thực hành, chọn nhiệm vụ cần sửa.</p>
              {rows
                .filter((r) => r.latest)
                .map((r) => (
                  <button
                    key={r.id}
                    className={btn + " w-full justify-between text-left"}
                    onClick={() => go(r.phase)}
                  >
                    {r.label}
                    <span>
                      {r.latest === "retry"
                        ? "Thử lại"
                        : r.latest === "assisted"
                          ? "Có hỗ trợ"
                          : r.latest === "independent"
                            ? "Đạt độc lập"
                            : "Tự đánh giá"}
                    </span>
                  </button>
                ))}
              <button className={primary} onClick={() => record("reflection", "self-review")}>
                Đã nhìn lại kết quả
              </button>
            </>
          )}
          {phase === "review" && (
            <>
              <p>Nhớ lại âm đọc của chữ 难.</p>
              {field("review", "Pinyin có thanh điệu")}
              {actions("review", "nán / nan2", () => matchesPinyin(draft.review ?? "", "nán"))}
              <p className="text-xs">Ôn tức thời, chưa tích hợp lịch FSRS riêng từng kỹ năng.</p>
            </>
          )}
          <div className="border-t border-slate-200 pt-4">
            <p className="mb-2 text-sm text-slate-600">Đề xuất từ lịch sử: {next.label}</p>
            <button
              className={btn}
              onClick={() => {
                if (next.id === "typing") setMode("typing");
                else if (next.id === "pinyin") setMode("pinyin");
                go(next.phase);
              }}
            >
              Luyện phần đề xuất
            </button>
            {idx < 6 && (
              <button className={btn + " ml-2 mt-2"} onClick={() => go(phases[idx + 1][0])}>
                Phần tiếp theo
              </button>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
