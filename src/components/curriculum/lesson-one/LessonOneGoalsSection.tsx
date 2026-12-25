import type { RefObject } from "react";
import { Check, Volume2 } from "lucide-react";
import { greetingPilot } from "@/core/curriculum/catalog";
import { lessonOneSecondaryClass } from "./lesson-one-clips";

type Props = {
  headingRef: RefObject<HTMLHeadingElement | null>;
  playing: string | null;
  onSpeak: (target: string, once?: boolean) => void | Promise<void>;
};

export function LessonOneGoalsSection({ headingRef, playing, onSpeak }: Props) {
  return (
    <>
      <h2 ref={headingRef} tabIndex={-1} className="text-xl font-semibold focus:outline-none">
        Bạn sẽ học được gì?
      </h2>
      <div className="rounded-lg border-l-4 border-[var(--primary)] bg-[var(--primary-subtle)] p-5">
        <p lang="zh-Hans" className="hanzi text-6xl font-bold leading-tight text-[var(--primary)]">
          你好
        </p>
        <p className="mt-2 text-lg font-medium">nǐ hǎo</p>
        <p className="mt-1 text-sm text-[#0369A1]">NHĨ HẢO · Xin chào</p>
        <button
          className={`${lessonOneSecondaryClass} mt-4`}
          aria-pressed={playing === "你好"}
          onClick={() => onSpeak("你好")}
        >
          <Volume2 aria-hidden="true" className="size-4" />{" "}
          {playing === "你好" ? "Dừng phát âm" : "Nghe phát âm"}
        </button>
      </div>
      <ul className="space-y-3">
        {greetingPilot.goals.map((g) => (
          <li key={g} className="flex gap-2 text-sm leading-6">
            <Check aria-hidden="true" className="mt-1 size-4 shrink-0 text-[#0369A1]" />
            {g}
          </li>
        ))}
      </ul>
    </>
  );
}
