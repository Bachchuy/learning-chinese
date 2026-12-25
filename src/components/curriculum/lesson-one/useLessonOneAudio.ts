import { useEffect, useRef, useState } from "react";
import { useReadingCue } from "../KaraokeReading";
import { lessonOneReadingCues } from "@/core/curriculum/karaoke";
import { lessonOneAudio, lessonOneWords } from "@/core/curriculum/lesson-one";
import { availableClip, LESSON_ONE_CLIPS } from "./lesson-one-clips";

export function useLessonOneAudio() {
  const [audioMessage, setAudioMessage] = useState("");
  const [localAvailable, setLocalAvailable] = useState(false);
  const [repeat, setRepeat] = useState(false);
  const playerRef = useRef<HTMLAudioElement | null>(null);
  const [playing, setPlaying] = useState<string | null>(null);
  const [slow, setSlow] = useState(false);
  const readingCue = useReadingCue(playerRef, playing, lessonOneReadingCues);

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
    const clip = LESSON_ONE_CLIPS[target];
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

  return {
    audioMessage,
    setAudioMessage,
    localAvailable,
    repeat,
    setRepeat,
    playing,
    slow,
    setSlow,
    readingCue,
    stopAudio,
    speak,
    audioButtonLabel,
    canSpeak,
  };
}
