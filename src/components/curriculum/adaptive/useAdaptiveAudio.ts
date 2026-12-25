"use client";

import { useEffect, useRef, useState } from "react";
import {
  activeReadingItem,
  readingPassageBounds,
  type ReadingAudio,
} from "@/core/curriculum/reading-karaoke";
import type { ContextAudio } from "@/core/curriculum/context-audio";
import type { ExternalAudioCredit } from "@/core/curriculum/external-audio-server";
import type { CandidateLabel, PlayMode } from "./types";

export function useAdaptiveAudio({
  audio,
  candidateClips,
  candidateLabels,
  externalCredits,
  preview,
}: {
  audio?: ReadingAudio;
  candidateClips: Record<string, string>;
  candidateLabels: Record<string, CandidateLabel>;
  externalCredits: Record<string, ExternalAudioCredit>;
  preview: boolean;
}) {
  const [time, setTime] = useState(-1),
    [playing, setPlaying] = useState(false),
    [playMode, setPlayMode] = useState<PlayMode>("idle"),
    [activeId, setActiveId] = useState<string | null>(null),
    [autoScroll, setAutoScroll] = useState(false);
  const player = useRef<HTMLAudioElement>(null),
    stopAt = useRef<number | null>(null),
    modeRef = useRef<PlayMode>("idle");
  const fullPlayer = useRef<HTMLAudioElement>(null),
    candidatePlayer = useRef<HTMLAudioElement>(null);
  const [candidateStatus, setCandidateStatus] = useState("");

  function stopCandidate() {
    candidatePlayer.current?.pause();
    setCandidateStatus("");
  }

  function stop() {
    player.current?.pause();
    stopAt.current = null;
    modeRef.current = "idle";
    setPlayMode("idle");
    setPlaying(false);
    setActiveId(null);
    setTime(-1);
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

  return {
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
    passageBounds: readingPassageBounds(audio),
    stopCandidate,
    playCandidate,
    playContext,
    stop,
    playPassage,
    playSentence,
    onTick,
    pauseResume,
    seekReading,
  };
}
