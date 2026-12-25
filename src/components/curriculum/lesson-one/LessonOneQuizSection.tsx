import type { ReactNode, RefObject } from "react";
import Link from "next/link";
import { ArrowRight, Check, CheckCircle2, RotateCcw, Volume2, X } from "lucide-react";
import type { BeginnerQuestion } from "@/core/curriculum/lesson-one-quiz";
import { lessonOnePrimaryClass, lessonOneSecondaryClass } from "./lesson-one-clips";

type Props = {
  headingRef: RefObject<HTMLHeadingElement | null>;
  finished: boolean;
  localAvailable: boolean;
  questions: BeginnerQuestion[];
  question: number;
  current: BeginnerQuestion;
  selected: number | null;
  submitted: boolean;
  answers: boolean[];
  playing: string | null;
  onSelect: (index: number) => void;
  onSubmit: () => void;
  onNext: () => void;
  onReset: () => void;
  onSpeak: (target: string, once?: boolean) => void | Promise<void>;
  playSection: (target: string, label: string) => ReactNode;
};

export function LessonOneQuizSection({
  headingRef,
  finished,
  localAvailable,
  questions,
  question,
  current,
  selected,
  submitted,
  answers,
  playing,
  onSelect,
  onSubmit,
  onNext,
  onReset,
  onSpeak,
  playSection,
}: Props) {
  if (finished) {
    return (
      <>
        <div className="space-y-2 text-center">
          <CheckCircle2 aria-hidden="true" className="mx-auto size-10 text-[#0369A1]" />
          <h2 ref={headingRef} tabIndex={-1} className="text-2xl font-bold focus:outline-none">
            Hoàn thành học thử
          </h2>
          <p className="font-mono text-4xl font-bold tabular-nums text-[var(--primary)]">
            {answers.filter(Boolean).length}/{questions.length}
          </p>
          <p className="text-sm text-[#475569]">Câu trả lời đúng.</p>
        </div>
        <div className="space-y-2">
          {questions.map((q, i) => (
            <div key={q.id} className="flex gap-2 border-t border-[#E2E8F0] py-3 text-sm">
              {answers[i] ? (
                <Check aria-hidden="true" className="size-5 shrink-0 text-[#047857]" />
              ) : (
                <X aria-hidden="true" className="size-5 shrink-0 text-[#BE123C]" />
              )}
              <span>
                {answers[i] ? "Đúng" : "Cần ôn lại"} · {q.prompt}
              </span>
            </div>
          ))}
        </div>
        <div className="flex flex-wrap gap-3">
          <button className={lessonOnePrimaryClass} onClick={onReset}>
            <RotateCcw aria-hidden="true" className="size-4" /> Học lại
          </button>
          <Link className={lessonOneSecondaryClass} href="/learn/hanyu">
            Về mục lục
          </Link>
        </div>
      </>
    );
  }

  return (
    <>
      {question === 0 && localAvailable && (
        <details className="space-y-3 rounded-xl border border-[#E2E8F0] p-4">
          <summary className="cursor-pointer font-semibold">
            Luyện nghe theo giáo trình (trang 10)
          </summary>
          <div className="mt-3 space-y-3">
            <p className="text-sm">
              Đọc các âm tiết ở bốn thanh điệu: yi, wu, yu, ba, da, bu, nü, kou, bai, hei, ma, ni,
              hao.
            </p>
            {playSection("exercise-tones", "Nghe luyện thanh điệu")}
            <p className="text-sm">
              Biến điệu: nǐ hǎo, měi hǎo, wǔ bǎi, Běihǎi, gěi nǐ, yǔfǎ, kěyǐ, fǔdǎo.
            </p>
            {playSection("exercise-sandhi", "Nghe luyện biến điệu")}
            <p className="text-sm">
              Phân biệt thanh mẫu: ba/pa, da/ta, ga/ka; tiếp tục với u, ai, ao/ou.
            </p>
            {playSection("exercise-initials", "Nghe phân biệt thanh mẫu")}
            <p className="text-sm">Phân biệt vận mẫu: a/o, e/o, ai/ei, ao/ou.</p>
            {playSection("exercise-finals", "Nghe phân biệt vận mẫu")}
            <p className="text-sm">Phân biệt âm và thanh điệu (trang 11).</p>
            {playSection("exercise-contrast", "Nghe phân biệt âm và thanh")}
          </div>
        </details>
      )}
      <p className="text-xs font-mono font-semibold tracking-wider text-[#0369A1]">
        CÂU {question + 1}/{questions.length}
      </p>
      <h2 ref={headingRef} tabIndex={-1} className="text-xl font-semibold focus:outline-none">
        {current.prompt}
      </h2>
      {current.listen && (
        <button
          type="button"
          className={lessonOneSecondaryClass}
          onClick={() => onSpeak(current.listen!, true)}
          aria-pressed={playing === current.listen}
        >
          <Volume2 aria-hidden="true" className="size-4" />
          Nghe câu hỏi
        </button>
      )}
      <fieldset disabled={submitted} className="space-y-2">
        <legend className="sr-only">Chọn một đáp án</legend>
        {current.choices.map((choice, i) => {
          const correct = submitted && i === current.answer;
          const wrong = submitted && i === selected && i !== current.answer;
          return (
            <label
              key={i}
              className={`flex min-h-[52px] items-center gap-3 rounded-lg border p-3 text-sm font-medium ${submitted ? "cursor-default" : "cursor-pointer"} ${correct ? "border-[#047857] bg-[#ECFDF5]" : wrong ? "border-[#BE123C] bg-[#FFF1F2]" : selected === i ? "border-[var(--primary)] bg-[var(--primary-subtle)]" : "border-[#8190A6] bg-white"} focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-[var(--primary)]`}
            >
              <input
                type="radio"
                name="pilot-answer"
                value={i}
                checked={selected === i}
                onClick={() => {
                  if (selected === i) void onSpeak(current.audio[i], true);
                }}
                onChange={() => {
                  onSelect(i);
                  void onSpeak(current.audio[i], true);
                }}
                className="size-4 shrink-0 accent-[var(--primary)]"
              />
              <span className="font-mono text-xs text-[#475569]">
                {String.fromCharCode(65 + i)}
              </span>
              <span className="flex-1 text-lg font-medium">{choice}</span>
              {playing === current.audio[i] ? (
                <Volume2
                  aria-hidden="true"
                  className="size-5 text-blue-700 motion-safe:animate-pulse"
                />
              ) : (
                <Volume2 aria-hidden="true" className="size-4 text-slate-500" />
              )}
              {correct ? (
                <span className="flex items-center gap-1 text-xs text-[#047857]">
                  <Check aria-hidden="true" className="size-4" />
                  Đúng
                </span>
              ) : wrong ? (
                <span className="flex items-center gap-1 text-xs text-[#BE123C]">
                  <X aria-hidden="true" className="size-4" />
                  Sai
                </span>
              ) : null}
            </label>
          );
        })}
      </fieldset>
      {submitted && (
        <div
          role="status"
          className="rounded-lg border-l-4 border-[var(--primary)] bg-[#F8FAFC] p-4 text-sm leading-6"
        >
          <p className="font-semibold">
            {selected === current.answer ? "Chính xác!" : "Chưa đúng. Hãy xem lại quy tắc."}
          </p>
          <p className="mt-1 text-[#475569]">{current.explanation}</p>
        </div>
      )}
      <button
        className={`${lessonOnePrimaryClass} w-full sm:w-auto`}
        disabled={!submitted && selected === null}
        onClick={submitted ? onNext : onSubmit}
      >
        {submitted
          ? question === questions.length - 1
            ? "Xem kết quả"
            : "Câu tiếp theo"
          : "Kiểm tra đáp án"}
        <ArrowRight aria-hidden="true" className="size-4" />
      </button>
    </>
  );
}
