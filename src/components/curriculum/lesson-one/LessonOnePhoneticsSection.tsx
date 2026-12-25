import type { RefObject } from "react";
import { Volume2 } from "lucide-react";
import { PhoneticMatrix } from "../PhoneticMatrix";
import {
  availableClip,
  LESSON_ONE_PAIRS,
  LESSON_ONE_TONE_LABELS,
  LESSON_ONE_TONES,
  lessonOneSecondaryClass,
} from "./lesson-one-clips";

type Props = {
  headingRef: RefObject<HTMLHeadingElement | null>;
  playing: string | null;
  localAvailable: boolean;
  onSpeak: (target: string, once?: boolean) => void | Promise<void>;
  audioButtonLabel: (target: string, label: string) => string;
};

export function LessonOnePhoneticsSection({
  headingRef,
  playing,
  localAvailable,
  onSpeak,
  audioButtonLabel,
}: Props) {
  return (
    <>
      <h2 ref={headingRef} tabIndex={-1} className="text-xl font-semibold focus:outline-none">
        Ngữ âm · 语音
      </h2>
      <PhoneticMatrix playing={playing} onSpeak={onSpeak} available={localAvailable} />
      <h3 className="text-lg font-semibold">Bốn thanh điệu · 声调</h3>
      <p className="text-sm leading-6 text-[#475569]">
        Đường nét biểu diễn cao độ khái quát khi đọc từng âm tiết riêng lẻ. Trong lời nói liên tục,
        thanh điệu có thể biến đổi.
      </p>
      <div className="grid grid-cols-2 gap-3">
        {LESSON_ONE_TONES.map((t) => (
          <div key={t.n} className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3 sm:p-4">
            <div className="flex items-baseline justify-between">
              <span className="flex flex-wrap gap-1 text-2xl font-semibold text-[var(--primary)]">
                {localAvailable
                  ? ["a", "i", "u"].map((v, i) => {
                      const id = `tone-${t.n}-${v}`;
                      const label = LESSON_ONE_TONE_LABELS[t.n - 1][i];
                      return (
                        <button
                          key={id}
                          type="button"
                          aria-label={`Nghe ${label}`}
                          aria-pressed={playing === id}
                          onClick={() => onSpeak(id)}
                          className={`min-h-11 min-w-9 rounded-md px-1 focus-visible:outline-2 motion-safe:active:scale-95 ${playing === id ? "bg-blue-700 text-white motion-safe:animate-pulse" : "hover:bg-blue-100"}`}
                        >
                          {label}
                        </button>
                      );
                    })
                  : t.mark}
              </span>
              <span className="font-mono text-xs text-[#475569]">0{t.n}</span>
            </div>
            <svg
              viewBox="0 0 88 76"
              className="mx-auto my-2 h-20 w-full max-w-36"
              aria-hidden="true"
            >
              <path
                d="M8 14H80 M8 38H80 M8 62H80"
                fill="none"
                stroke="#E2E8F0"
                strokeDasharray="3 3"
              />
              <path
                d={t.path}
                fill="none"
                stroke="var(--primary)"
                strokeWidth="3"
                strokeLinecap="round"
              />
            </svg>
            <p className="text-sm font-medium">
              Thanh {t.n} · {t.label}
            </p>
            <button
              type="button"
              aria-pressed={playing === `tone${t.n}`}
              aria-label={audioButtonLabel(`tone${t.n}`, `thanh ${t.n}`)}
              onClick={() => onSpeak(`tone${t.n}`)}
              className={`${lessonOneSecondaryClass} mt-3 w-full`}
            >
              <Volume2 aria-hidden="true" className="size-4" />
              {playing === `tone${t.n}` ? "Dừng" : "Nghe"}
            </button>
          </div>
        ))}
      </div>
      <div className="space-y-2 border-t border-[#E2E8F0] pt-4">
        <h3 className="font-semibold">Thanh mẫu bật hơi</h3>
        <p className="text-sm leading-6 text-[#475569]">
          Đặt bàn tay trước miệng khi tập. Trong các cặp dưới đây, âm bên phải bật hơi mạnh hơn âm
          bên trái.
        </p>
        <div className="grid grid-cols-3 gap-2">
          {LESSON_ONE_PAIRS.map((pair) => (
            <div
              key={pair.label}
              className="rounded-md bg-[var(--primary-subtle)] p-2 text-center text-[var(--primary)]"
            >
              <p className="font-mono text-lg font-semibold">{pair.label}</p>
              <p className="text-sm">{pair.example}</p>
              {availableClip(pair.label) ? (
                <button
                  type="button"
                  aria-label={audioButtonLabel(pair.label, pair.label)}
                  aria-pressed={playing === pair.label}
                  onClick={() => onSpeak(pair.label)}
                  className="mx-auto mt-1 flex size-11 items-center justify-center rounded-md hover:bg-white focus-visible:outline-2"
                >
                  <Volume2 aria-hidden="true" className="size-5" />
                </button>
              ) : (
                <p className="mt-2 text-xs text-[#475569]">Chưa có bản thu</p>
              )}
            </div>
          ))}
        </div>
      </div>
    </>
  );
}
