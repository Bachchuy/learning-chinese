import type { Dispatch, RefObject, SetStateAction } from "react";
import Link from "next/link";
import { Check, Volume2 } from "lucide-react";
import { lessonTwoWords } from "@/core/curriculum/lesson-two";
import {
  lessonTwoButtonClass,
  lessonTwoPrimaryClass,
  lessonTwoQuizQuestions,
} from "./lesson-two-quiz";
import type { SpeakFn } from "./LessonTwoControls";

type Props = {
  headingRef: RefObject<HTMLHeadingElement | null>;
  done: boolean;
  setDone: Dispatch<SetStateAction<boolean>>;
  qi: number;
  setQi: Dispatch<SetStateAction<number>>;
  chosen: number | null;
  setChosen: Dispatch<SetStateAction<number | null>>;
  checked: boolean;
  setChecked: Dispatch<SetStateAction<boolean>>;
  score: number;
  setScore: Dispatch<SetStateAction<number>>;
  playing: string | null;
  onSpeak: SpeakFn;
  onStop: () => void;
};

export function LessonTwoQuizSection({
  headingRef,
  done,
  setDone,
  qi,
  setQi,
  chosen,
  setChosen,
  checked,
  setChecked,
  score,
  setScore,
  playing,
  onSpeak,
  onStop,
}: Props) {
  const q = lessonTwoQuizQuestions[qi];

  return (
    <>
      <h2 ref={headingRef} tabIndex={-1} className="text-xl font-semibold">
        Kiểm tra cuối bài
      </h2>
      {done ? (
        <>
          <p className="text-3xl font-bold text-blue-700">
            {score}/{lessonTwoQuizQuestions.length}
          </p>
          <button
            className={lessonTwoButtonClass}
            onClick={() => {
              setDone(false);
              setQi(0);
              setChosen(null);
              setChecked(false);
              setScore(0);
            }}
          >
            Làm lại
          </button>
          <Link className={lessonTwoPrimaryClass} href="/learn/hanyu/3">
            Bài tiếp theo
          </Link>
        </>
      ) : (
        <>
          <p className="text-xs font-semibold text-blue-700">
            CÂU {qi + 1}/{lessonTwoQuizQuestions.length}
          </p>
          <h3 className="text-lg font-semibold">{q.prompt}</h3>
          <fieldset disabled={checked} className="space-y-2">
            <legend className="sr-only">Chọn đáp án</legend>
            {q.options.map((i) => (
              <label
                key={i}
                className={`flex min-h-12 items-center gap-3 rounded-lg border p-3 ${checked && i === q.correct ? "border-emerald-600 bg-emerald-50" : checked && chosen === i ? "border-red-500 bg-red-50" : chosen === i ? "border-blue-600 bg-blue-50" : "border-slate-300"}`}
              >
                <input
                  type="radio"
                  name="l2answer"
                  checked={chosen === i}
                  onClick={() => {
                    if (chosen === i) void onSpeak("word-" + i, true);
                  }}
                  onChange={() => {
                    setChosen(i);
                    void onSpeak("word-" + i, true);
                  }}
                />
                <span lang="zh-Hans" className="hanzi flex-1 text-xl">
                  {lessonTwoWords[i][0]}
                </span>
                {playing === "word-" + i && (
                  <Volume2 className="size-4 motion-safe:animate-pulse text-blue-700" />
                )}
                {checked && i === q.correct && <Check className="size-5 text-emerald-700" />}
              </label>
            ))}
          </fieldset>
          {checked && (
            <p role="status" className="rounded bg-slate-50 p-3 text-sm">
              {chosen === q.correct ? "Chính xác!" : "Chưa đúng."} {lessonTwoWords[q.correct][0]} ·{" "}
              {lessonTwoWords[q.correct][1]} · {lessonTwoWords[q.correct][4]}
            </p>
          )}
          <button
            className={lessonTwoPrimaryClass}
            disabled={chosen === null}
            onClick={() => {
              onStop();
              if (!checked) {
                setChecked(true);
                if (chosen === q.correct) setScore((v) => v + 1);
              } else if (qi === lessonTwoQuizQuestions.length - 1) setDone(true);
              else {
                setQi((v) => v + 1);
                setChosen(null);
                setChecked(false);
              }
            }}
          >
            {checked
              ? qi === lessonTwoQuizQuestions.length - 1
                ? "Xem kết quả"
                : "Câu tiếp theo"
              : "Kiểm tra đáp án"}
          </button>
        </>
      )}
    </>
  );
}
