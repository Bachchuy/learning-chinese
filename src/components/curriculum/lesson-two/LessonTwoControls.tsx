import { Square, Volume2 } from "lucide-react";
import { lessonTwoButtonClass } from "./lesson-two-quiz";

export type SpeakFn = (id: string, once?: boolean) => void | Promise<void>;

export function LessonTwoAudioButton({
  id,
  label,
  compact = false,
  available,
  playing,
  onSpeak,
}: {
  id: string;
  label: string;
  compact?: boolean;
  available: string[];
  playing: string | null;
  onSpeak: SpeakFn;
}) {
  if (!available.includes(id)) return null;
  const isPlaying = playing === id;
  return (
    <button
      type="button"
      aria-pressed={isPlaying}
      aria-label={(isPlaying ? "Dừng " : "Nghe ") + label.replace(/^Nghe\s+/, "")}
      onClick={() => onSpeak(id)}
      className={
        lessonTwoButtonClass +
        (compact ? " size-11 shrink-0 self-start px-0" : "") +
        (isPlaying ? " bg-blue-700 text-white border-blue-700 motion-safe:animate-pulse" : "")
      }
    >
      {isPlaying ? (
        <Square aria-hidden="true" className="size-4" />
      ) : (
        <Volume2 aria-hidden="true" className="size-4" />
      )}
      {!compact && label}
    </button>
  );
}

export function LessonTwoDrillCell({
  id,
  label,
  available,
  playing,
  onSpeak,
}: {
  id: string;
  label: string;
  available: string[];
  playing: string | null;
  onSpeak: SpeakFn;
}) {
  const isPlaying = playing === id;
  return (
    <button
      key={id}
      disabled={!available.includes(id)}
      type="button"
      aria-label={(isPlaying ? "Dừng " : "Nghe ") + label}
      aria-pressed={isPlaying}
      onClick={() => onSpeak(id)}
      className={`flex min-h-12 w-full items-center justify-center gap-1 rounded-md border p-2 text-sm font-semibold focus-visible:outline-2 disabled:opacity-60 motion-safe:active:scale-95 ${isPlaying ? "border-blue-700 bg-blue-700 text-white motion-safe:animate-pulse" : "border-blue-200 bg-blue-50 text-blue-900 hover:bg-blue-100"}`}
    >
      {label}
      {isPlaying ? (
        <Square aria-hidden="true" className="size-3" />
      ) : (
        <Volume2 aria-hidden="true" className="size-3 opacity-60" />
      )}
    </button>
  );
}
