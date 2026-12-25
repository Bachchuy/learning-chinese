"use client";
import { useRef, useState, useEffect } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Volume2, Square, CheckCircle2, Pause, Play } from "lucide-react";
import {
  readingPassageBounds,
  activeReadingItem,
  formatReadingTime,
  type ReadingAudio,
} from "@/core/curriculum/reading-karaoke";
import { GrammarPattern } from "./GrammarPattern";
import { HanziWriterView } from "@/components/HanziWriterView";
import {
  moduleList,
  activeAudioToken,
  type LessonV2,
  type LessonBlock,
  type LessonItem,
  type VerifiedAudio,
} from "@/core/curriculum/lesson-v2";
import {
  exercisePlan,
  evaluateExercise,
  completeResponse,
  promptText,
  type Approval,
} from "@/core/curriculum/exercise-policy";
import {
  collapseContext,
  displayPrompt,
  type ItemPresentation,
  type LessonPresentation,
} from "@/core/curriculum/presentation";
import { useLessonField, useLessonVisit } from "./CurriculumProgress";
import { contextParts, type ContextAudio } from "@/core/curriculum/context-audio";
import type { ExternalAudioCredit } from "@/core/curriculum/external-audio-server";
const primary =
  "min-h-12 rounded-xl bg-blue-700 px-4 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2";
const secondary =
  "min-h-11 rounded-xl border border-slate-300 bg-white px-3 text-sm font-medium hover:bg-blue-50 focus-visible:outline-2";
function SourceImages({ meta }: { meta?: ItemPresentation }) {
  if (!meta?.images?.length) return null;
  return (
    <div className="grid gap-3 sm:grid-cols-2" aria-label="Hình minh họa giáo trình">
      {meta.images.map((img, n) => (
        <figure key={n} className="min-w-0 rounded-xl border border-slate-200 p-2">
          {/* eslint-disable-next-line @next/next/no-img-element -- verified local private image; never use public image optimizer */}
          <img
            src={img.src}
            alt={img.label}
            width={img.width}
            height={img.height}
            className="mx-auto h-auto max-w-full object-contain"
            loading="lazy"
          />
          <figcaption className="mt-1 text-center text-xs text-slate-600">{img.label}</figcaption>
        </figure>
      ))}
    </div>
  );
}
function ContextItem({ i, meta }: { i: LessonItem; meta: ItemPresentation }) {
  const body = (
    <div className="space-y-2 break-words">
      <p
        className="whitespace-pre-wrap text-base leading-7"
        style={{ overflowWrap: "anywhere", whiteSpace: "pre-wrap" }}
        lang="zh-Hans"
      >
        {i.speaker ? i.speaker + ": " : ""}
        {promptText(i)}
      </p>
      {i.pinyin && i.pinyin !== promptText(i) && (
        <p className="text-sm text-slate-600">{i.pinyin}</p>
      )}
      {i.meaning && <p className="text-sm">{i.meaning}</p>}
      {i.rows?.length ? (
        <div className="overflow-x-auto" style={{ maxWidth: "100%", overflowX: "auto" }}>
          <table className="min-w-full text-sm">
            <tbody>
              {i.rows.map((r, j) => (
                <tr key={j}>
                  {r.map((c, k) => (
                    <td key={k} className="border border-slate-200 p-2">
                      {c}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
      {i.options?.length && (
        <p className="whitespace-pre-wrap text-sm leading-6">
          {i.options.map((o) => o.text).join("\n")}
        </p>
      )}
      <SourceImages meta={meta} />
    </div>
  );
  return (
    <aside
      data-item-id={i.id}
      data-presentation-role={meta.role}
      className="min-w-0 rounded-xl border border-slate-200 bg-slate-50 p-3"
    >
      {collapseContext(meta) ? (
        <details>
          <summary className="min-h-11 cursor-pointer text-sm font-semibold text-slate-700">
            Ngữ cảnh gốc (đã ghép vào bài luyện)
          </summary>
          {body}
        </details>
      ) : (
        <>
          <p className="mb-2 text-xs font-semibold text-blue-800">
            {meta.role === "oral"
              ? "Luyện đọc thành tiếng · Không chấm tự động"
              : meta.category === "worked-example"
                ? "Ví dụ mẫu"
                : "Ngữ cảnh bài tập"}
          </p>
          {body}
        </>
      )}
    </aside>
  );
}
function Exercise({
  b,
  i,
  lessonKey,
  approval,
  meta,
}: {
  b: LessonBlock;
  i: LessonItem;
  lessonKey: string;
  approval?: Approval;
  meta?: ItemPresentation;
}) {
  const [response, setResponse] = useLessonField<string[]>(lessonKey, "v2-answer:" + i.id, []);
  const [checked, setChecked] = useLessonField(lessonKey, "v2-checked:" + i.id, false);
  const plan = exercisePlan(b, i),
    choices = plan.choices,
    ordering = plan.mode === "ordering";
  const values = Array.from({ length: plan.slots }, (_, n) => response[n] ?? "");
  const actual = ordering ? response : values;
  const result = evaluateExercise(b, i, actual, approval);
  function setSlot(n: number, value: string) {
    setChecked(false);
    setResponse((v) =>
      Array.from({ length: plan.slots }, (_, j) => (j === n ? value : (v[j] ?? "")))
    );
  }
  const reference = i.answerSource !== "none" && !!i.answer?.length;
  return (
    <article
      data-item-id={i.id}
      data-presentation-role="exercise"
      className="min-w-0 space-y-3 rounded-2xl border border-slate-200 bg-white p-4"
    >
      <p
        className="whitespace-pre-wrap text-lg leading-relaxed font-semibold"
        style={{ overflowWrap: "anywhere", whiteSpace: "pre-wrap" }}
        lang="zh-Hans"
      >
        {displayPrompt(promptText(i))}
      </p>
      <SourceImages meta={meta} />
      {i.explanation && <p className="text-sm text-slate-600">{i.explanation}</p>}
      {ordering ? (
        <>
          <div className="flex flex-wrap gap-2">
            {choices.map((o) => (
              <button
                type="button"
                key={o.id}
                disabled={response.includes(o.id)}
                className={secondary}
                onClick={() => {
                  setChecked(false);
                  setResponse((v) => [...v, o.id]);
                }}
              >
                {o.text}
              </button>
            ))}
          </div>
          <div className="rounded-xl bg-slate-50 p-3 text-sm">
            {response.map((id) => choices.find((o) => o.id === id)?.text ?? id).join(" · ") ||
              "Chọn câu đầu tiên"}
            <button
              type="button"
              className="ml-2 min-h-11 text-blue-700"
              onClick={() => {
                setResponse([]);
                setChecked(false);
              }}
            >
              Làm lại
            </button>
          </div>
        </>
      ) : plan.mode === "choice" ? (
        <div className="space-y-2">
          {values.map((v, n) => (
            <fieldset key={n}>
              <legend className="text-sm text-slate-600">Vị trí {n + 1}</legend>
              <div className="flex flex-wrap gap-2">
                {choices.map((o) => (
                  <button
                    type="button"
                    key={o.id}
                    aria-pressed={v === o.id}
                    className={secondary + (v === o.id ? " border-blue-500 bg-blue-50" : "")}
                    onClick={() => setSlot(n, o.id)}
                  >
                    {o.id}. {o.text}
                  </button>
                ))}
              </div>
            </fieldset>
          ))}
        </div>
      ) : plan.mode === "slots" ? (
        <>
          <div className="flex flex-wrap gap-2 text-sm text-slate-700">
            {choices.map((o) => (
              <span key={o.id} className="rounded border px-2 py-1">
                {o.text}
              </span>
            ))}
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            {values.map((v, n) => (
              <label key={n} className="text-sm">
                Chỗ trống {n + 1}
                <input
                  className="mt-1 w-full min-h-11 rounded-xl border border-slate-500 p-3 text-base focus-visible:outline-2 focus-visible:outline-offset-2"
                  value={v}
                  onChange={(e) => setSlot(n, e.target.value)}
                />
              </label>
            ))}
          </div>
        </>
      ) : (
        <>
          <div className="flex flex-wrap gap-2 text-sm text-slate-700">
            {choices.map((o) => (
              <span key={o.id} className="rounded border px-2 py-1">
                {o.text}
              </span>
            ))}
          </div>
          <textarea
            className="w-full rounded-xl border border-slate-500 p-3 text-base focus-visible:outline-2 focus-visible:outline-offset-2"
            rows={3}
            aria-label="Câu trả lời"
            value={values[0]}
            onChange={(e) => setSlot(0, e.target.value)}
            placeholder="Nhập câu trả lời"
          />
        </>
      )}
      <button
        type="button"
        className={secondary + " disabled:opacity-40"}
        disabled={!completeResponse(plan, actual)}
        onClick={() => setChecked(true)}
      >
        {approval ? "Đối chiếu phụ lục" : reference ? "Xem đáp án tham khảo" : "Lưu câu trả lời"}
      </button>
      {checked && result.status !== "incomplete" && (
        <div role="status" className="rounded-xl bg-slate-50 p-3 text-sm">
          {result.reference.length > 0 ? (
            <>
              <p className="font-semibold">
                {result.status === "correct"
                  ? "Khớp đáp án phụ lục"
                  : result.status === "incorrect"
                    ? "Chưa khớp đáp án phụ lục"
                    : "Đáp án tham khảo — chưa chấm điểm"}
              </p>
              <ol className="mt-2 space-y-2">
                {result.reference.map((x, n) => (
                  <li
                    key={n}
                    className="whitespace-pre-wrap rounded-lg border border-slate-200 bg-white p-3"
                    style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}
                  >
                    <span className="mr-2 text-xs text-slate-600">
                      {plan.mode === "slots" ? "Chỗ " + (n + 1) : "Mục " + (n + 1)}
                    </span>
                    <span lang="zh-Hans" className="text-base leading-7">
                      {plan.mode === "ordering" || plan.mode === "choice"
                        ? (choices.find((o) => o.id === x)?.text ?? x)
                        : x}
                    </span>
                  </li>
                ))}
              </ol>
              <p className="text-xs text-slate-600">
                {i.answerSource === "source-key"
                  ? result.status === "correct" || result.status === "incorrect"
                    ? "Đã đối chiếu nguồn; cách diễn đạt khác có thể vẫn hợp lệ."
                    : "Trích phụ lục; chưa có phê duyệt chấm tự động."
                  : i.answerSource === "open-ended"
                    ? "Một cách trả lời có thể dùng; không phải đáp án duy nhất."
                    : "Đề xuất hiệu đính; chưa được nghiệm thu."}
              </p>
            </>
          ) : (
            <p>Đã lưu câu trả lời. Dạng bài này cần tự đánh giá hoặc giáo viên nhận xét.</p>
          )}
        </div>
      )}
    </article>
  );
}
function Reading({
  b,
  audio,
  time,
  activeId,
  showPinyin,
  showMeaning,
  onPlay,
  candidateClips,
  candidateLabels,
  onCandidate,
  autoScroll,
}: {
  b: LessonBlock;
  audio?: VerifiedAudio;
  time: number;
  activeId: string | null;
  showPinyin: boolean;
  showMeaning: boolean;
  onPlay: (id: string) => void;
  candidateClips: Record<string, string>;
  candidateLabels: Record<string, "approved" | "shared" | "synthetic" | "external">;
  onCandidate: (id: string) => void;
  autoScroll: boolean;
}) {
  const refs = useRef<Record<string, HTMLElement | null>>({});
  useEffect(() => {
    if (autoScroll && activeId && b.items.some((i) => i.id === activeId))
      refs.current[activeId]?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [activeId, autoScroll, b.items]);
  return (
    <div className="space-y-3">
      {b.items.map((i) => {
        const cue = audio?.cues.find((c) => c.itemId === i.id);
        const active = activeAudioToken(audio, i.id, time);
        const han = Array.from(i.hanzi ?? ""),
          speech = han.filter((c) => /\p{Script=Han}/u.test(c));
        const compact = (x: string) =>
          x
            .normalize("NFC")
            .toLowerCase()
            .replace(/[^\p{L}]/gu, "");
        const usable =
          !!cue?.tokens.length &&
          cue.tokens.map((t) => t.text).join("") === speech.join("") &&
          compact(cue.tokens.map((t) => t.pinyin).join("")) === compact(i.pinyin ?? "") &&
          cue.tokens.every((t, k) => t.text === speech[k]);
        let index = 0;
        return (
          <article
            key={i.id}
            ref={(el) => {
              refs.current[i.id] = el;
            }}
            data-reading-item={i.id}
            className={
              "min-w-0 rounded-2xl border p-4 transition-colors duration-150 " +
              (activeId === i.id ? "border-blue-300 bg-blue-50/40" : "border-slate-200 bg-white")
            }
          >
            <div className="flex items-start gap-3">
              <div className="min-w-0 flex-1">
                {i.speaker && <p className="text-xs font-semibold text-blue-700">{i.speaker}</p>}
                <p
                  lang="zh-Hans"
                  className="hanzi break-words text-2xl font-semibold leading-relaxed text-slate-900"
                >
                  {usable
                    ? han.map((c, k) => {
                        if (!/\p{Script=Han}/u.test(c)) return <span key={k}>{c}</span>;
                        const t = index++;
                        return (
                          <span
                            key={k}
                            data-karaoke-active={activeId === i.id && active === t}
                            className={
                              activeId === i.id && active === t
                                ? "rounded-sm bg-blue-200 text-blue-950"
                                : ""
                            }
                          >
                            {c}
                          </span>
                        );
                      })
                    : i.hanzi}
                </p>
                {showPinyin && (
                  <p className="mt-1 break-words text-sm leading-7 text-slate-600" lang="zh-Latn">
                    {usable
                      ? cue.tokens.map((tk, k) => (
                          <span
                            key={k}
                            data-karaoke-active={activeId === i.id && active === k}
                            className={
                              activeId === i.id && active === k
                                ? "rounded-sm bg-blue-200 text-blue-950"
                                : ""
                            }
                          >
                            {tk.pinyin}
                            {k < cue.tokens.length - 1 ? " " : ""}
                          </span>
                        ))
                      : i.pinyin}
                  </p>
                )}
                {showMeaning && <p className="mt-2 text-sm text-slate-700">{i.meaning}</p>}
                {cue && !usable && (
                  <p className="mt-1 text-xs text-slate-500">
                    Nghe câu gốc · chưa có mốc từng chữ đủ tin cậy
                  </p>
                )}
              </div>
              {cue ? (
                <button
                  type="button"
                  className={secondary}
                  aria-label={"Nghe câu " + i.id}
                  onClick={() => onPlay(i.id)}
                >
                  <Volume2 className="size-4" />
                </button>
              ) : (
                candidateClips[i.id] && (
                  <button
                    type="button"
                    className={secondary}
                    aria-label={
                      candidateLabels[i.id] === "approved"
                        ? "Nghe câu đã kiểm duyệt"
                        : candidateLabels[i.id] === "synthetic"
                          ? "Nghe câu bằng giọng tổng hợp — chưa duyệt"
                          : "Nghe thử câu — chưa duyệt"
                    }
                    onClick={() => onCandidate(i.id)}
                  >
                    <Volume2 className="inline size-4" />
                    {candidateLabels[i.id] === "approved"
                      ? "Nghe câu đã kiểm duyệt"
                      : candidateLabels[i.id] === "synthetic" && (
                          <span className="ml-1">Giọng tổng hợp</span>
                        )}
                  </button>
                )
              )}
            </div>
          </article>
        );
      })}
    </div>
  );
}
function ContextAudioCard({ context, onPlay }: { context: ContextAudio; onPlay: () => void }) {
  const parts = contextParts(context);
  if (!parts) return null;
  return (
    <details className="rounded-xl border border-teal-200 bg-teal-50 p-3" data-context-audio="true">
      <summary className="min-h-11 cursor-pointer text-sm font-semibold text-teal-900">
        {context.partialContext
          ? "Nghe ví dụ trong giáo trình"
          : context.characterContext
            ? "Nghe chữ trong ngữ cảnh"
            : "Nghe từ trong ngữ cảnh"}
      </summary>
      <div className="space-y-2 pt-2">
        <p lang="zh-Hans" className="hanzi text-xl leading-relaxed">
          {parts[0]}
          <mark className="rounded bg-amber-200 px-0.5 font-bold text-slate-900">{parts[1]}</mark>
          {parts[2]}
        </p>
        <p className="text-sm text-slate-700">{context.pinyin}</p>
        {context.meaning && <p className="text-sm text-slate-700">{context.meaning}</p>}
        <button type="button" className={secondary} onClick={onPlay}>
          <Volume2 className="inline size-4" /> Nghe cả câu
        </button>
        {context.sourceLabel && (
          <p className="text-xs font-medium text-teal-900">Nguồn: {context.sourceLabel}</p>
        )}
        <p className="text-xs text-teal-900">
          Bản thu giáo trình trong ngữ cảnh — không phải phát âm từ độc lập; chưa nghiệm thu.
        </p>
        {context.partialContext && (
          <p className="text-xs text-slate-700">
            Ví dụ tham chiếu cho cấu trúc hoặc biến thể; không phải bản đọc đầy đủ mục từ.
          </p>
        )}
        {context.characterContext && (
          <p className="text-xs text-slate-700">
            Khớp chữ và Pinyin; nghĩa trong câu có thể khác nghĩa của mục từ đang học.
          </p>
        )}
      </div>
    </details>
  );
}
export function AdaptiveLessonRenderer({
  lesson,
  audio,
  fullTrack,
  candidateClips = {},
  candidateLabels = {},
  externalCredits = {},
  contextAudio = {},
  preview = false,
  approvals = {},
  presentation = {},
  notes = {},
  approvedCorrectionIds = [],
}: {
  lesson: LessonV2;
  audio?: ReadingAudio;
  fullTrack?: string;
  candidateClips?: Record<string, string>;
  candidateLabels?: Record<string, "approved" | "shared" | "synthetic" | "external">;
  externalCredits?: Record<string, ExternalAudioCredit>;
  contextAudio?: Record<string, ContextAudio>;
  preview?: boolean;
  approvals?: Record<string, Approval>;
  presentation?: LessonPresentation;
  notes?: Record<string, string>;
  approvedCorrectionIds?: string[];
}) {
  const key = preview ? "preview:" + lesson.lessonKey : lesson.lessonKey;
  useLessonVisit(key);
  const modules = moduleList(lesson);
  const [selected, setSelected] = useLessonField(key, "v2-module", modules[0]?.kind ?? "reading");
  const [showPinyin, setPinyin] = useState(true),
    [showMeaning, setMeaning] = useState(true);
  const [time, setTime] = useState(-1),
    [playing, setPlaying] = useState(false),
    [playMode, setPlayMode] = useState<"idle" | "passage" | "single">("idle"),
    [activeId, setActiveId] = useState<string | null>(null),
    [autoScroll, setAutoScroll] = useState(false);
  const player = useRef<HTMLAudioElement>(null),
    stopAt = useRef<number | null>(null),
    modeRef = useRef<"idle" | "passage" | "single">("idle");
  const fullPlayer = useRef<HTMLAudioElement>(null),
    candidatePlayer = useRef<HTMLAudioElement>(null);
  const [candidateStatus, setCandidateStatus] = useState("");
  function stopCandidate() {
    candidatePlayer.current?.pause();
    setCandidateStatus("");
  }
  function playCandidate(id: string) {
    const a = candidatePlayer.current,
      url = candidateClips[id];
    if (!a || !url) return;
    stop();
    fullPlayer.current?.pause();
    a.pause();
    a.src = url;
    setCandidateStatus(
      candidateLabels[id] === "approved"
        ? "Đang nghe bản thu đã kiểm duyệt"
        : candidateLabels[id] === "external"
          ? externalCredits[id]?.sourceKind === "pinyin-syllable"
            ? "Đang nghe mẫu âm tiết Pinyin — chưa nghiệm thu"
            : "Đang nghe bản thu bổ sung ngoài giáo trình — chưa nghiệm thu"
          : candidateLabels[id] === "synthetic"
            ? "Đang nghe giọng tổng hợp — chưa xác minh phát âm"
            : candidateLabels[id] === "shared"
              ? "Đang nghe bản thu từ bài khác — chưa duyệt"
              : "Đang nghe đoạn tách tự động — chưa duyệt"
    );
    void a
      .play()
      .catch(() =>
        setCandidateStatus(
          candidateLabels[id] === "approved"
            ? "Không phát được bản thu câu."
            : "Không phát được đoạn tách thử nghiệm."
        )
      );
  }
  function playContext(context: ContextAudio) {
    const a = candidatePlayer.current;
    if (!a || !preview) return;
    stop();
    fullPlayer.current?.pause();
    a.pause();
    a.src = context.src;
    setCandidateStatus("Đang nghe cả câu ngữ cảnh — không phải phát âm từ độc lập");
    void a.play().catch(() => setCandidateStatus("Không phát được câu ngữ cảnh."));
  }
  const corrected = approvedCorrectionIds.length > 0;
  const current = modules.find((m) => m.kind === selected) ?? modules[0],
    idx = modules.indexOf(current);
  const passageBounds = readingPassageBounds(audio);
  function stop() {
    player.current?.pause();
    stopAt.current = null;
    modeRef.current = "idle";
    setPlayMode("idle");
    setPlaying(false);
    setActiveId(null);
    setTime(-1);
  }
  function playPassage() {
    stopCandidate();
    fullPlayer.current?.pause();
    const a = player.current,
      bounds = readingPassageBounds(audio);
    if (!a || !audio || !bounds) return;
    modeRef.current = "passage";
    stopAt.current = bounds.endMs;
    setPlayMode("passage");
    setTime(bounds.startMs);
    setActiveId(activeReadingItem(audio, bounds.startMs));
    a.currentTime = bounds.startMs / 1000;
    setPlaying(true);
    void a.play().catch(stop);
  }
  function playSentence(id: string) {
    stopCandidate();
    fullPlayer.current?.pause();
    const a = player.current,
      cue = audio?.cues.find((c) => c.itemId === id);
    if (!a || !cue) return;
    modeRef.current = "single";
    stopAt.current = cue.endMs;
    setPlayMode("single");
    setActiveId(cue.itemId);
    setTime(cue.startMs);
    a.currentTime = cue.startMs / 1000;
    setPlaying(true);
    void a.play().catch(stop);
  }
  function onTick() {
    const a = player.current;
    if (!a || modeRef.current === "idle") return;
    const ms = a.currentTime * 1000;
    if (stopAt.current !== null && ms >= stopAt.current - 25) {
      stop();
      return;
    }
    setTime(ms);
    if (modeRef.current === "passage") setActiveId(activeReadingItem(audio, ms));
  }
  useEffect(() => {
    let frame = 0;
    const tick = () => {
      if (player.current && !player.current.paused) onTick();
      frame = requestAnimationFrame(tick);
    };
    if (playing) frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  });
  function pauseResume() {
    const a = player.current;
    if (!a || playMode === "idle") return;
    if (a.paused) {
      setPlaying(true);
      void a.play().catch(stop);
    } else {
      a.pause();
      setPlaying(false);
    }
  }
  function seekReading(value: number) {
    const a = player.current;
    if (!a || playMode === "idle" || !audio) return;
    if (playMode === "passage") {
      const bounds = readingPassageBounds(audio);
      if (!bounds) return;
      const ms =
        bounds.startMs +
        (Math.min(1000, Math.max(0, value)) / 1000) * (bounds.endMs - bounds.startMs);
      a.currentTime = ms / 1000;
      setTime(ms);
      setActiveId(activeReadingItem(audio, ms));
      return;
    }
    const cue = audio.cues.find((c) => c.itemId === activeId);
    if (!cue) return;
    const ms = cue.startMs + (Math.min(100, Math.max(0, value)) / 100) * (cue.endMs - cue.startMs);
    a.currentTime = ms / 1000;
    setTime(ms);
  }
  if (!current) return <p>Chưa có học liệu.</p>;
  return (
    <div className="mx-auto max-w-5xl space-y-5 rounded-2xl bg-[#F8FAFC] p-3 sm:p-5">
      <header className="space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <p className="text-xs font-semibold text-blue-700">
            {preview
              ? corrected
                ? "BẢN HỌC V79 · CHƯA NGHIỆM THU"
                : "BẢN NHÁP · CHƯA NGHIỆM THU"
              : corrected
                ? "BÀI HỌC · CÓ HIỆU ĐÍNH V79"
                : "BÀI HỌC"}
          </p>
          {corrected && (
            <span
              data-v79-corrected="true"
              className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-900"
            >
              Có hiệu đính V79 · mốc từng chữ tạm thời
            </span>
          )}
        </div>
        <h1 lang="zh-Hans" className="hanzi text-4xl font-bold">
          {lesson.titleHanzi}
        </h1>
        <p className="text-lg text-slate-700">{lesson.titleVi}</p>
        <p className="text-sm text-slate-600">
          Phần {idx + 1}/{modules.length} · {current.label}
        </p>
        <div className="flex gap-1">
          {modules.map((m, i) => (
            <span
              key={m.kind}
              className={"h-2 flex-1 rounded-full " + (i === idx ? "bg-blue-700" : "bg-slate-200")}
            />
          ))}
        </div>
      </header>
      {selected === "reading" && audio && (
        <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              className={primary}
              onClick={() => (playMode !== "idle" ? stop() : playPassage())}
            >
              {playMode !== "idle" ? (
                <Square className="inline size-4" />
              ) : (
                <Volume2 className="inline size-4" />
              )}{" "}
              {playMode === "passage"
                ? "Dừng bài khóa"
                : playMode === "single"
                  ? "Dừng câu đang nghe"
                  : "Nghe bài khóa"}
            </button>
            {playMode !== "idle" && (
              <button type="button" className={secondary} onClick={pauseResume}>
                {playing ? <Pause className="inline size-4" /> : <Play className="inline size-4" />}{" "}
                {playing ? "Tạm dừng" : "Phát tiếp"}
              </button>
            )}
            <label className="ml-auto flex min-h-11 items-center gap-2 text-sm text-slate-700">
              <input
                type="checkbox"
                checked={autoScroll}
                onChange={(e) => setAutoScroll(e.target.checked)}
              />{" "}
              Tự cuộn
            </label>
          </div>
          {playMode === "passage" && passageBounds ? (
            <label className="block text-xs text-slate-600">
              Tua bài khóa · {formatReadingTime(Math.max(0, time))} /{" "}
              {formatReadingTime(passageBounds.endMs)}
              <input
                className="mt-1 w-full accent-blue-700"
                type="range"
                min={0}
                max={1000}
                step={1}
                value={Math.round(
                  Math.max(
                    0,
                    Math.min(
                      1000,
                      ((time - passageBounds.startMs) /
                        (passageBounds.endMs - passageBounds.startMs)) *
                        1000
                    )
                  )
                )}
                onChange={(e) => seekReading(Number(e.target.value))}
                aria-label="Tua bài khóa"
              />
            </label>
          ) : playMode === "single" && activeId ? (
            (() => {
              const c = audio.cues.find((x) => x.itemId === activeId);
              return c ? (
                <label className="block text-xs text-slate-600">
                  Tua câu đang nghe · {formatReadingTime(Math.max(0, time))} /{" "}
                  {formatReadingTime(c.endMs)}
                  <input
                    className="mt-1 w-full accent-blue-700"
                    type="range"
                    min={0}
                    max={100}
                    step={1}
                    value={Math.round(
                      Math.max(0, Math.min(100, ((time - c.startMs) / (c.endMs - c.startMs)) * 100))
                    )}
                    onChange={(e) => seekReading(Number(e.target.value))}
                    aria-label="Tua trong câu"
                  />
                </label>
              ) : null;
            })()
          ) : null}
          <p role="status" className="text-xs text-slate-600">
            {playMode === "passage"
              ? "Đang nghe toàn bộ bài khóa liền mạch từ bản thu gốc (tự dừng trước Từ mới)."
              : playMode === "single"
                ? "Đang nghe riêng một câu từ bản thu gốc."
                : "Phát liền mạch toàn bộ Bài khóa từ bản thu gốc; tự dừng trước Từ mới."}
          </p>
        </div>
      )}
      {fullTrack && (
        <aside className="rounded-2xl border border-blue-200 bg-blue-50 p-4 space-y-2">
          <p className="font-semibold text-blue-900">
            <Volume2 className="inline size-5" /> Audio giáo trình — toàn bài
          </p>
          <audio
            ref={fullPlayer}
            onPlay={() => {
              stopCandidate();
              stop();
            }}
            key={fullTrack}
            controls
            preload="none"
            src={fullTrack}
            className="w-full max-w-full"
            aria-label="Nghe toàn bộ bản thu giáo trình"
          />
          <p className="text-xs text-slate-700">
            Bản thu gốc; chưa đồng bộ hoàn toàn theo từng câu hoặc từ vựng.
          </p>
          {Object.keys(candidateClips).length > 0 && (
            <p className="text-xs text-slate-700">
              Có {Object.keys(candidateClips).length} mục nghe thử (bản thu và giọng tổng hợp được
              ghi nhãn riêng); chưa duyệt phát âm và ranh giới.
            </p>
          )}
          {candidateStatus && (
            <p role="status" className="text-sm text-blue-900">
              {candidateStatus}{" "}
              <button className={secondary} onClick={stopCandidate}>
                Dừng đoạn thử
              </button>
            </p>
          )}
          <audio
            ref={candidatePlayer}
            preload="none"
            onEnded={stopCandidate}
            onError={() => setCandidateStatus("Không phát được đoạn tách thử nghiệm.")}
          />
        </aside>
      )}
      <div className="grid gap-4 md:grid-cols-[180px_minmax(0,1fr)]">
        <nav className="flex flex-wrap gap-2 md:flex-col" aria-label="Nội dung bài">
          {modules.map((m) => (
            <button
              key={m.kind}
              className={
                secondary +
                (m.kind === current.kind ? " bg-blue-50 text-blue-800 border-blue-300" : "")
              }
              aria-current={m.kind === current.kind ? "step" : undefined}
              onClick={() => {
                stop();
                stopCandidate();
                setSelected(m.kind);
              }}
            >
              {m.label}
            </button>
          ))}
        </nav>
        <section
          className="min-w-0 space-y-4"
          style={{ minWidth: 0, maxWidth: "100%", overflowWrap: "anywhere" }}
        >
          <h2 className="text-xl font-bold">{current.label}</h2>
          {current.kind === "reading" && (
            <div className="flex flex-wrap gap-2">
              <button
                className={secondary}
                aria-pressed={showPinyin}
                onClick={() => setPinyin((v) => !v)}
              >
                {showPinyin ? "Ẩn Pinyin" : "Hiện Pinyin"}
              </button>
              <button
                className={secondary}
                aria-pressed={showMeaning}
                onClick={() => setMeaning((v) => !v)}
              >
                {showMeaning ? "Ẩn nghĩa" : "Hiện nghĩa"}
              </button>
              {!audio && (
                <p className="self-center text-xs text-slate-600">Chưa có mốc audio đã xác minh.</p>
              )}
            </div>
          )}
          {current.blocks.map((b) => (
            <div key={b.id} className="space-y-3">
              <h3 className="font-semibold">{b.title}</h3>
              {b.origin === "supplement" && (
                <p className="text-xs text-slate-600">Nội dung bổ trợ</p>
              )}
              {b.instructions && <p className="text-sm text-slate-600">{b.instructions}</p>}
              {notes[b.id] && (
                <p className="rounded-xl border border-slate-300 bg-slate-50 p-3 text-sm leading-6">
                  <strong>Lưu ý nguồn: </strong>
                  {notes[b.id]}
                </p>
              )}
              {b.kind === "reading" ? (
                <Reading
                  b={b}
                  audio={audio}
                  time={time}
                  activeId={activeId}
                  autoScroll={autoScroll}
                  showPinyin={showPinyin}
                  showMeaning={showMeaning}
                  onPlay={playSentence}
                  candidateClips={candidateClips}
                  candidateLabels={candidateLabels}
                  onCandidate={playCandidate}
                />
              ) : (
                b.items.map((i) => {
                  const hanzi = i.hanzi?.trim(),
                    title = i.title?.trim(),
                    pinyin = i.pinyin?.trim(),
                    prompt = i.prompt?.trim();
                  const heading = hanzi || title || pinyin || prompt;
                  const chineseHeading =
                    heading &&
                    /\p{Script=Han}/u.test(heading) &&
                    !/\p{Script=Latin}/u.test(heading);
                  const headingLanguage =
                    hanzi || chineseHeading
                      ? "zh-Hans"
                      : heading === pinyin
                        ? "zh-Latn"
                        : undefined;
                  return presentation[i.id]?.role ? (
                    <ContextItem key={i.id} i={i} meta={presentation[i.id]} />
                  ) : ["exercises", "quiz", "comprehension"].includes(b.kind) ? (
                    <Exercise
                      key={i.id}
                      b={b}
                      i={i}
                      lessonKey={key}
                      approval={approvals[i.id]}
                      meta={presentation[i.id]}
                    />
                  ) : (
                    <div
                      key={i.id}
                      className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4"
                    >
                      {heading && (
                        <p
                          lang={headingLanguage}
                          className={
                            hanzi
                              ? "hanzi break-words text-2xl font-semibold text-slate-900"
                              : "whitespace-pre-wrap break-words text-base font-semibold text-slate-900"
                          }
                        >
                          {heading}
                        </p>
                      )}
                      {candidateClips[i.id] && (
                        <button
                          type="button"
                          className={secondary}
                          aria-label={
                            candidateLabels[i.id] === "approved"
                              ? "Nghe bản thu đã kiểm duyệt"
                              : candidateLabels[i.id] === "synthetic"
                                ? "Nghe giọng tổng hợp — chưa duyệt"
                                : "Nghe thử — chưa duyệt"
                          }
                          onClick={() => playCandidate(i.id)}
                        >
                          <Volume2 className="inline size-4" />{" "}
                          {candidateLabels[i.id] === "approved"
                            ? "Nghe bản thu đã kiểm duyệt"
                            : candidateLabels[i.id] === "synthetic"
                              ? "Giọng tổng hợp"
                              : "Nghe thử"}
                        </button>
                      )}
                      {preview && candidateLabels[i.id] === "external" && externalCredits[i.id] && (
                        <p className="text-xs text-slate-600">
                          {externalCredits[i.id].sourceKind === "pinyin-syllable"
                            ? "Mẫu âm tiết Pinyin, không phải bản đọc mục từ: "
                            : "Nguồn ngoài giáo trình: "}
                          {externalCredits[i.id].author} ·{" "}
                          <a
                            className="underline"
                            href={externalCredits[i.id].sourceUrl}
                            target="_blank"
                            rel="noreferrer"
                          >
                            Bản thu gốc
                          </a>{" "}
                          ·{" "}
                          <a
                            className="underline"
                            href={externalCredits[i.id].licenseUrl}
                            target="_blank"
                            rel="noreferrer"
                          >
                            {externalCredits[i.id].license}
                          </a>{" "}
                          · Chuyển sang WAV mono 16 kHz; chưa nghiệm thu.
                        </p>
                      )}
                      {preview &&
                        b.kind === "vocabulary" &&
                        contextAudio[i.id] &&
                        (!candidateClips[i.id] ||
                          externalCredits[i.id]?.sourceKind === "pinyin-syllable") && (
                          <ContextAudioCard
                            context={contextAudio[i.id]}
                            onPlay={() => playContext(contextAudio[i.id])}
                          />
                        )}{" "}
                      {hanzi && title && title !== heading && (
                        <p className="font-semibold">{title}</p>
                      )}
                      {pinyin && pinyin !== heading && (
                        <p lang="zh-Latn" className="break-words text-sm text-slate-600">
                          {pinyin}
                        </p>
                      )}
                      {prompt && prompt !== heading && prompt !== title && prompt !== pinyin && (
                        <p className="whitespace-pre-wrap break-words text-slate-700">{prompt}</p>
                      )}
                      {(i.hanViet || i.wordType) && (
                        <p className="text-xs font-semibold text-sky-800">
                          {[i.hanViet, i.wordType].filter(Boolean).join(" · ")}
                        </p>
                      )}
                      {i.meaning && <p>{i.meaning}</p>}
                      {i.explanation && <p className="text-sm leading-6">{i.explanation}</p>}
                      {i.constraints?.map((c, j) => (
                        <p key={j} className="rounded-lg bg-amber-50 p-2 text-sm text-amber-900">
                          {c}
                        </p>
                      ))}
                      {i.collocations?.length ? (
                        <p className="text-sm text-blue-800">{i.collocations.join(" · ")}</p>
                      ) : null}
                      {i.examples?.map((ex, j) =>
                        ex.segments.length && i.formula?.length ? (
                          <GrammarPattern
                            key={j}
                            title={i.title ?? "Ví dụ"}
                            formula={i.formula}
                            example={ex.segments}
                            pinyin={ex.pinyin}
                            meaning={ex.meaning}
                          />
                        ) : (
                          <div key={j} className="rounded-xl bg-slate-50 p-3">
                            <p lang="zh-Hans" className="hanzi text-xl font-semibold">
                              {ex.hanzi}
                            </p>
                            <p className="text-sm text-slate-600">{ex.pinyin}</p>
                            <p className="text-sm">{ex.meaning}</p>
                          </div>
                        )
                      )}
                      {i.rows && (
                        <div
                          className="overflow-x-auto"
                          style={{ maxWidth: "100%", overflowX: "auto" }}
                        >
                          <table className="min-w-full text-sm">
                            <thead>
                              <tr>
                                {i.columns?.map((c, j) => (
                                  <th className="p-2 text-left" key={j}>
                                    {c}
                                  </th>
                                ))}
                              </tr>
                            </thead>
                            <tbody>
                              {i.rows.map((r, j) => (
                                <tr key={j}>
                                  {r.map((c, k) => (
                                    <td className="border border-slate-200 p-2" key={k}>
                                      {c}
                                    </td>
                                  ))}
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                      {b.kind === "writing" && i.hanzi && Array.from(i.hanzi).length === 1 && (
                        <HanziWriterView hanzi={i.hanzi} pinyin={i.pinyin} meaning={i.meaning} />
                      )}
                    </div>
                  );
                })
              )}
            </div>
          ))}
          {idx < modules.length - 1 ? (
            <button
              className={selected === "reading" && audio ? secondary : primary}
              onClick={() => {
                stop();
                stopCandidate();
                setSelected(modules[idx + 1].kind);
              }}
            >
              Tiếp theo: {modules[idx + 1].label} <ArrowRight className="inline size-4" />
            </button>
          ) : (
            <p className="flex gap-2 text-sm text-slate-600">
              <CheckCircle2 className="size-5" />
              {preview
                ? "Đã đến cuối bản nháp. Chưa tính vào thành tựu học liệu chính thức."
                : "Đã đến cuối bài học."}
            </p>
          )}
        </section>
      </div>
      {!preview && (
        <Link href="/learn/hanyu" className={secondary}>
          <ArrowLeft className="inline size-4" /> Về lộ trình Hán ngữ
        </Link>
      )}
      {audio && (
        <audio
          ref={player}
          src={audio.src}
          preload="auto"
          onTimeUpdate={onTick}
          onSeeked={onTick}
          onEnded={stop}
          onError={stop}
        />
      )}
    </div>
  );
}
