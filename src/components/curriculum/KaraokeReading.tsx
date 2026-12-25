"use client";
import { useEffect, useState, type RefObject } from "react";
import { activeReadingCue, type ReadingCue, type CueMap } from "@/core/curriculum/karaoke";

export function useReadingCue(
  player: RefObject<HTMLAudioElement | null>,
  playing: string | null,
  map: CueMap
) {
  const [cue, setCue] = useState<ReadingCue | null>(null);
  useEffect(() => {
    const audio = player.current,
      cues = playing ? map[playing] : undefined;
    if (!audio || !cues) return;
    let frame = 0,
      previous: ReadingCue | null | undefined = undefined;
    const tick = () => {
      if (player.current !== audio) return;
      const next = audio.paused || audio.ended ? null : activeReadingCue(cues, audio.currentTime);
      if (next !== previous) {
        previous = next;
        setCue(next);
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
    };
  }, [player, playing, map]);
  // During clip changes, stale cue objects are not members of the new map.
  return playing && cue && map[playing]?.includes(cue) ? cue : null;
}
type Tokens = {
  hanzi: readonly string[];
  pinyin: readonly string[];
  punctuation: string;
  pinyinPunctuation: string;
};
export function KaraokeReading({
  tokens,
  cue,
  line,
  showPinyin,
  hanziClass = "hanzi text-2xl font-semibold",
}: {
  tokens: Tokens;
  cue: ReadingCue | null;
  line: number;
  showPinyin: boolean;
  hanziClass?: string;
}) {
  const active = (i: number) => cue?.line === line && i >= cue.from && i < cue.to;
  const classes = (i: number) =>
    "rounded-[4px] motion-safe:transition-colors motion-safe:duration-100 " +
    (active(i) ? "bg-violet-100 text-violet-800 ring-1 ring-violet-200" : "");
  return (
    <div data-karaoke-line={line}>
      <p lang="zh-Hans" className={hanziClass}>
        {tokens.hanzi.map((c, i) => (
          <span key={i} data-karaoke-active={active(i) ? "true" : undefined} className={classes(i)}>
            {c}
          </span>
        ))}
        {tokens.punctuation}
      </p>
      {showPinyin && (
        <p className="mt-1 whitespace-pre-wrap">
          {tokens.pinyin.map((c, i) => (
            <span
              key={i}
              data-karaoke-active={active(i) ? "true" : undefined}
              className={classes(i)}
            >
              {c}
            </span>
          ))}
          {tokens.pinyinPunctuation}
        </p>
      )}
    </div>
  );
}
