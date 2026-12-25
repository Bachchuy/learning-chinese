"use client";

import { useEffect, useRef } from "react";
import { Pause, Play, Square, Volume2 } from "lucide-react";
import {
  activeAudioToken,
  type LessonBlock,
  type VerifiedAudio,
} from "@/core/curriculum/lesson-v2";
import { formatReadingTime, type ReadingAudio } from "@/core/curriculum/reading-karaoke";
import {
  PRIMARY_BUTTON_CLASS,
  SECONDARY_BUTTON_CLASS,
  type CandidateLabel,
  type PlayMode,
} from "./types";

export function ReadingAudioControls({
  audio,
  passageBounds,
  playMode,
  playing,
  time,
  activeId,
  autoScroll,
  onTogglePassage,
  onPauseResume,
  onAutoScrollChange,
  onSeek,
}: {
  audio: ReadingAudio;
  passageBounds?: { startMs: number; endMs: number };
  playMode: PlayMode;
  playing: boolean;
  time: number;
  activeId: string | null;
  autoScroll: boolean;
  onTogglePassage: () => void;
  onPauseResume: () => void;
  onAutoScrollChange: (checked: boolean) => void;
  onSeek: (value: number) => void;
}) {
  return (
    <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4">
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" className={PRIMARY_BUTTON_CLASS} onClick={onTogglePassage}>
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
          <button type="button" className={SECONDARY_BUTTON_CLASS} onClick={onPauseResume}>
            {playing ? <Pause className="inline size-4" /> : <Play className="inline size-4" />}{" "}
            {playing ? "Tạm dừng" : "Phát tiếp"}
          </button>
        )}
        <label className="ml-auto flex min-h-11 items-center gap-2 text-sm text-slate-700">
          <input
            type="checkbox"
            checked={autoScroll}
            onChange={(e) => onAutoScrollChange(e.target.checked)}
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
                  ((time - passageBounds.startMs) / (passageBounds.endMs - passageBounds.startMs)) *
                    1000
                )
              )
            )}
            onChange={(e) => onSeek(Number(e.target.value))}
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
                onChange={(e) => onSeek(Number(e.target.value))}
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
  );
}

export function AdaptiveReading({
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
  candidateLabels: Record<string, CandidateLabel>;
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
                  className={SECONDARY_BUTTON_CLASS}
                  aria-label={"Nghe câu " + i.id}
                  onClick={() => onPlay(i.id)}
                >
                  <Volume2 className="size-4" />
                </button>
              ) : (
                candidateClips[i.id] && (
                  <button
                    type="button"
                    className={SECONDARY_BUTTON_CLASS}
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
