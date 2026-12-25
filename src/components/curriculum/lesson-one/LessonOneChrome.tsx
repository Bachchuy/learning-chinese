import Link from "next/link";
import { ArrowLeft, Check } from "lucide-react";
import { LESSON_ONE_SECTIONS, lessonOneSecondaryClass } from "./lesson-one-clips";

export function LessonOneHeader({
  step,
  finished,
  percent,
}: {
  step: number;
  finished: boolean;
  percent: number;
}) {
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link
          href="/learn/hanyu"
          className="inline-flex min-h-11 items-center gap-2 text-sm text-[#475569] focus-visible:outline-2"
        >
          <ArrowLeft aria-hidden="true" className="size-4" /> Mục lục
        </Link>
        <span className="rounded-md border border-[#E2E8F0] bg-white px-3 py-1.5 text-xs font-medium text-[#475569]">
          Bài 1
        </span>
      </div>
      <header className="space-y-2">
        <p className="text-xs font-mono font-semibold tracking-wider text-[#0369A1]">
          HÁN NGỮ · QUYỂN 01 · BÀI 01
        </p>
        <h1 className="text-3xl font-bold tracking-tight">Chào hỏi và phát âm</h1>
        <div className="flex items-center justify-between text-xs font-medium text-[#475569]">
          <span>
            {finished ? "Hoàn tất phiên học" : `Phần ${step + 1}/6 · ${LESSON_ONE_SECTIONS[step]}`}
          </span>
          <span className="font-mono tabular-nums">{percent}%</span>
        </div>
        <div
          role="progressbar"
          aria-label="Tiến độ phiên học"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={percent}
          className="h-2 overflow-hidden rounded-full bg-[#E2E8F0]"
        >
          <div
            className="h-full rounded-full bg-[var(--primary)] motion-safe:transition-[width]"
            style={{ width: `${percent}%` }}
          />
        </div>
        <ol
          aria-label="Các phần bài học"
          className="grid grid-cols-3 sm:grid-cols-6 gap-1 text-center text-[11px] sm:text-xs"
        >
          {LESSON_ONE_SECTIONS.map((s, i) => (
            <li
              key={s}
              aria-current={!finished && step === i ? "step" : undefined}
              className={`rounded-md px-1 py-2 ${finished || i < step ? "bg-[#F8FAFC] text-[#475569]" : i === step ? "bg-[var(--primary-subtle)] font-semibold text-[var(--primary)]" : "text-[#64748B]"}`}
            >
              {finished || i < step ? (
                <Check aria-hidden="true" className="mr-0.5 inline size-3" />
              ) : null}
              {s}
            </li>
          ))}
        </ol>
      </header>
    </>
  );
}

export function LessonOneLicenseFooter() {
  return (
    <details className="text-xs leading-5 text-[#475569]">
      <summary className="cursor-pointer min-h-11 flex items-center font-medium">
        Nguồn bản thu và giấy phép
      </summary>
      <p className="mb-2">
        Shtooka: Wei Gao, Vion Nicolas (
        <a
          className="underline"
          href="https://creativecommons.org/licenses/by/2.0/fr/"
          target="_blank"
          rel="noreferrer"
        >
          CC BY 2.0 FR
        </a>
        ); Yue Tan (
        <a
          className="underline"
          href="https://creativecommons.org/licenses/by-sa/3.0/us/"
          target="_blank"
          rel="noreferrer"
        >
          CC BY-SA 3.0 US
        </a>
        ). Lời chào: Sjors Provoost (
        <a
          className="underline"
          href="https://creativecommons.org/licenses/by-sa/3.0/"
          target="_blank"
          rel="noreferrer"
        >
          CC BY-SA 3.0
        </a>
        ). Các bản thu được chuyển sang MP3, điều chỉnh âm lượng và ghép khoảng nghỉ cho cặp đối
        chiếu; giữ nguyên nội dung.
      </p>
      <a
        className="underline text-[var(--primary)]"
        href="/audio/hanyu/v1/l1-native-v2/credits.json"
        target="_blank"
        rel="noreferrer"
      >
        Danh mục từng bản thu, tác giả, liên kết gốc và giấy phép
      </a>
    </details>
  );
}

export function LessonOneAudioBar({
  slow,
  repeat,
  onToggleSlow,
  onToggleRepeat,
}: {
  slow: boolean;
  repeat: boolean;
  onToggleSlow: () => void;
  onToggleRepeat: () => void;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E8F0] pb-3">
      <span className="text-xs text-[#475569]">{"Phát âm"}</span>
      <button type="button" aria-pressed={slow} onClick={onToggleSlow} className={lessonOneSecondaryClass}>
        {slow ? "Chậm 0,75×" : "Thường 1×"}
      </button>
      <button
        type="button"
        aria-pressed={repeat}
        onClick={onToggleRepeat}
        className={lessonOneSecondaryClass}
      >
        {repeat ? "Lặp: Bật" : "Lặp: Tắt"}
      </button>
    </div>
  );
}
