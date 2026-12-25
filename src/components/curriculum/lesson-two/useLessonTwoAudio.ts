import { useEffect, useRef, useState } from "react";
import { useReadingCue } from "../KaraokeReading";
import { lessonTwoReadingCues } from "@/core/curriculum/karaoke";
import { lessonTwoWords } from "@/core/curriculum/lesson-two";
import { LESSON_TWO_ENDPOINT, type SourceExercises } from "./lesson-two-quiz";

export function useLessonTwoAudio() {
  const [available, setAvailable] = useState<string[]>([]);
  const [source, setSource] = useState<SourceExercises | null>(null);
  const [playing, setPlaying] = useState<string | null>(null);
  const [status, setStatus] = useState("");
  const [slow, setSlow] = useState(false);
  const [loop, setLoop] = useState(false);
  const player = useRef<HTMLAudioElement | null>(null);
  const readingCue = useReadingCue(player, playing, lessonTwoReadingCues);

  useEffect(() => {
    const c = new AbortController();
    fetch(LESSON_TWO_ENDPOINT, { signal: c.signal })
      .then((r) => (r.ok ? r.json() : []))
      .then((x) => {
        if (!c.signal.aborted && Array.isArray(x)) setAvailable(x);
      })
      .catch(() => {});
    fetch(LESSON_TWO_ENDPOINT + "?content=exercises", { signal: c.signal })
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

  async function speak(id: string, once = false) {
    const same = playing === id;
    stop();
    if (same && !once) return;
    if (!available.includes(id)) {
      setStatus("Bản thu gốc chưa có trên thiết bị.");
      return;
    }
    const a = new Audio(LESSON_TWO_ENDPOINT + "?clip=" + id);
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

  return {
    available,
    source,
    playing,
    status,
    setStatus,
    slow,
    setSlow,
    loop,
    setLoop,
    readingCue,
    stop,
    speak,
    canSpeakChar,
    speakChar,
  };
}
