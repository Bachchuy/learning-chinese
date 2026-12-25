"use client";
import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, CheckCircle2 } from "lucide-react";
import { moduleList } from "@/core/curriculum/lesson-v2";
import { useLessonField, useLessonVisit } from "./CurriculumProgress";
import {
  PRIMARY_BUTTON_CLASS,
  SECONDARY_BUTTON_CLASS,
  type AdaptiveLessonRendererProps,
} from "./adaptive/types";
import { ContextItem } from "./adaptive/ContextItem";
import { AdaptiveExercise } from "./adaptive/AdaptiveExercise";
import { AdaptiveReading, ReadingAudioControls } from "./adaptive/AdaptiveReading";
import { AdaptiveBlockItem } from "./adaptive/AdaptiveBlockItem";
import { FullTrackAudioPanel } from "./adaptive/FullTrackAudioPanel";
import { useAdaptiveAudio } from "./adaptive/useAdaptiveAudio";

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
}: AdaptiveLessonRendererProps) {
  const key = preview ? "preview:" + lesson.lessonKey : lesson.lessonKey;
  useLessonVisit(key);
  const modules = moduleList(lesson);
  const [selected, setSelected] = useLessonField(key, "v2-module", modules[0]?.kind ?? "reading");
  const [showPinyin, setPinyin] = useState(true),
    [showMeaning, setMeaning] = useState(true);

  const {
    time,
    playing,
    playMode,
    activeId,
    autoScroll,
    setAutoScroll,
    player,
    fullPlayer,
    candidatePlayer,
    candidateStatus,
    setCandidateStatus,
    passageBounds,
    stopCandidate,
    playCandidate,
    playContext,
    stop,
    playPassage,
    playSentence,
    onTick,
    pauseResume,
    seekReading,
  } = useAdaptiveAudio({
    audio,
    candidateClips,
    candidateLabels,
    externalCredits,
    preview,
  });

  const corrected = approvedCorrectionIds.length > 0;
  const current = modules.find((m) => m.kind === selected) ?? modules[0],
    idx = modules.indexOf(current);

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
        <ReadingAudioControls
          audio={audio}
          passageBounds={passageBounds}
          playMode={playMode}
          playing={playing}
          time={time}
          activeId={activeId}
          autoScroll={autoScroll}
          onTogglePassage={() => (playMode !== "idle" ? stop() : playPassage())}
          onPauseResume={pauseResume}
          onAutoScrollChange={setAutoScroll}
          onSeek={seekReading}
        />
      )}
      {fullTrack && (
        <FullTrackAudioPanel
          fullTrack={fullTrack}
          fullPlayer={fullPlayer}
          candidatePlayer={candidatePlayer}
          candidateCount={Object.keys(candidateClips).length}
          candidateStatus={candidateStatus}
          onFullPlay={() => {
            stopCandidate();
            stop();
          }}
          onStopCandidate={stopCandidate}
          onCandidateError={() => setCandidateStatus("Không phát được đoạn tách thử nghiệm.")}
        />
      )}
      <div className="grid gap-4 md:grid-cols-[180px_minmax(0,1fr)]">
        <nav className="flex flex-wrap gap-2 md:flex-col" aria-label="Nội dung bài">
          {modules.map((m) => (
            <button
              key={m.kind}
              className={
                SECONDARY_BUTTON_CLASS +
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
                className={SECONDARY_BUTTON_CLASS}
                aria-pressed={showPinyin}
                onClick={() => setPinyin((v) => !v)}
              >
                {showPinyin ? "Ẩn Pinyin" : "Hiện Pinyin"}
              </button>
              <button
                className={SECONDARY_BUTTON_CLASS}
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
                <AdaptiveReading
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
                b.items.map((i) =>
                  presentation[i.id]?.role ? (
                    <ContextItem key={i.id} i={i} meta={presentation[i.id]} />
                  ) : ["exercises", "quiz", "comprehension"].includes(b.kind) ? (
                    <AdaptiveExercise
                      key={i.id}
                      b={b}
                      i={i}
                      lessonKey={key}
                      approval={approvals[i.id]}
                      meta={presentation[i.id]}
                    />
                  ) : (
                    <AdaptiveBlockItem
                      key={i.id}
                      block={b}
                      item={i}
                      preview={preview}
                      candidateClips={candidateClips}
                      candidateLabels={candidateLabels}
                      externalCredits={externalCredits}
                      contextAudio={contextAudio}
                      onPlayCandidate={playCandidate}
                      onPlayContext={playContext}
                    />
                  )
                )
              )}
            </div>
          ))}
          {idx < modules.length - 1 ? (
            <button
              className={
                selected === "reading" && audio ? SECONDARY_BUTTON_CLASS : PRIMARY_BUTTON_CLASS
              }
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
        <Link href="/learn/hanyu" className={SECONDARY_BUTTON_CLASS}>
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
