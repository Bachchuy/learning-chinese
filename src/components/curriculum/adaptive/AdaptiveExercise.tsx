"use client";

import type { LessonBlock, LessonItem } from "@/core/curriculum/lesson-v2";
import {
  exercisePlan,
  evaluateExercise,
  completeResponse,
  promptText,
  type Approval,
} from "@/core/curriculum/exercise-policy";
import { displayPrompt, type ItemPresentation } from "@/core/curriculum/presentation";
import { useLessonField } from "../CurriculumProgress";
import { SourceImages } from "./SourceImages";
import { SECONDARY_BUTTON_CLASS } from "./types";

export function AdaptiveExercise({
  b,
  i,
  lessonKey,
  approval,
  meta,
}: {
  b: LessonBlock;
  i: LessonItem;
  lessonKey: string;
  approval?: Approval;
  meta?: ItemPresentation;
}) {
  const [response, setResponse] = useLessonField<string[]>(lessonKey, "v2-answer:" + i.id, []);
  const [checked, setChecked] = useLessonField(lessonKey, "v2-checked:" + i.id, false);
  const plan = exercisePlan(b, i),
    choices = plan.choices,
    ordering = plan.mode === "ordering";
  const values = Array.from({ length: plan.slots }, (_, n) => response[n] ?? "");
  const actual = ordering ? response : values;
  const result = evaluateExercise(b, i, actual, approval);

  function setSlot(n: number, value: string) {
    setChecked(false);
    setResponse((v) =>
      Array.from({ length: plan.slots }, (_, j) => (j === n ? value : (v[j] ?? "")))
    );
  }

  const reference = i.answerSource !== "none" && !!i.answer?.length;

  return (
    <article
      data-item-id={i.id}
      data-presentation-role="exercise"
      className="min-w-0 space-y-3 rounded-2xl border border-slate-200 bg-white p-4"
    >
      <p
        className="whitespace-pre-wrap text-lg leading-relaxed font-semibold"
        style={{ overflowWrap: "anywhere", whiteSpace: "pre-wrap" }}
        lang="zh-Hans"
      >
        {displayPrompt(promptText(i))}
      </p>
      <SourceImages meta={meta} />
      {i.explanation && <p className="text-sm text-slate-600">{i.explanation}</p>}
      {ordering ? (
        <>
          <div className="flex flex-wrap gap-2">
            {choices.map((o) => (
              <button
                type="button"
                key={o.id}
                disabled={response.includes(o.id)}
                className={SECONDARY_BUTTON_CLASS}
                onClick={() => {
                  setChecked(false);
                  setResponse((v) => [...v, o.id]);
                }}
              >
                {o.text}
              </button>
            ))}
          </div>
          <div className="rounded-xl bg-slate-50 p-3 text-sm">
            {response.map((id) => choices.find((o) => o.id === id)?.text ?? id).join(" · ") ||
              "Chọn câu đầu tiên"}
            <button
              type="button"
              className="ml-2 min-h-11 text-blue-700"
              onClick={() => {
                setResponse([]);
                setChecked(false);
              }}
            >
              Làm lại
            </button>
          </div>
        </>
      ) : plan.mode === "choice" ? (
        <div className="space-y-2">
          {values.map((v, n) => (
            <fieldset key={n}>
              <legend className="text-sm text-slate-600">Vị trí {n + 1}</legend>
              <div className="flex flex-wrap gap-2">
                {choices.map((o) => (
                  <button
                    type="button"
                    key={o.id}
                    aria-pressed={v === o.id}
                    className={
                      SECONDARY_BUTTON_CLASS + (v === o.id ? " border-blue-500 bg-blue-50" : "")
                    }
                    onClick={() => setSlot(n, o.id)}
                  >
                    {o.id}. {o.text}
                  </button>
                ))}
              </div>
            </fieldset>
          ))}
        </div>
      ) : plan.mode === "slots" ? (
        <>
          <div className="flex flex-wrap gap-2 text-sm text-slate-700">
            {choices.map((o) => (
              <span key={o.id} className="rounded border px-2 py-1">
                {o.text}
              </span>
            ))}
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            {values.map((v, n) => (
              <label key={n} className="text-sm">
                Chỗ trống {n + 1}
                <input
                  className="mt-1 w-full min-h-11 rounded-xl border border-slate-500 p-3 text-base focus-visible:outline-2 focus-visible:outline-offset-2"
                  value={v}
                  onChange={(e) => setSlot(n, e.target.value)}
                />
              </label>
            ))}
          </div>
        </>
      ) : (
        <>
          <div className="flex flex-wrap gap-2 text-sm text-slate-700">
            {choices.map((o) => (
              <span key={o.id} className="rounded border px-2 py-1">
                {o.text}
              </span>
            ))}
          </div>
          <textarea
            className="w-full rounded-xl border border-slate-500 p-3 text-base focus-visible:outline-2 focus-visible:outline-offset-2"
            rows={3}
            aria-label="Câu trả lời"
            value={values[0]}
            onChange={(e) => setSlot(0, e.target.value)}
            placeholder="Nhập câu trả lời"
          />
        </>
      )}
      <button
        type="button"
        className={SECONDARY_BUTTON_CLASS + " disabled:opacity-40"}
        disabled={!completeResponse(plan, actual)}
        onClick={() => setChecked(true)}
      >
        {approval ? "Đối chiếu phụ lục" : reference ? "Xem đáp án tham khảo" : "Lưu câu trả lời"}
      </button>
      {checked && result.status !== "incomplete" && (
        <div role="status" className="rounded-xl bg-slate-50 p-3 text-sm">
          {result.reference.length > 0 ? (
            <>
              <p className="font-semibold">
                {result.status === "correct"
                  ? "Khớp đáp án phụ lục"
                  : result.status === "incorrect"
                    ? "Chưa khớp đáp án phụ lục"
                    : "Đáp án tham khảo — chưa chấm điểm"}
              </p>
              <ol className="mt-2 space-y-2">
                {result.reference.map((x, n) => (
                  <li
                    key={n}
                    className="whitespace-pre-wrap rounded-lg border border-slate-200 bg-white p-3"
                    style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}
                  >
                    <span className="mr-2 text-xs text-slate-600">
                      {plan.mode === "slots" ? "Chỗ " + (n + 1) : "Mục " + (n + 1)}
                    </span>
                    <span lang="zh-Hans" className="text-base leading-7">
                      {plan.mode === "ordering" || plan.mode === "choice"
                        ? (choices.find((o) => o.id === x)?.text ?? x)
                        : x}
                    </span>
                  </li>
                ))}
              </ol>
              <p className="text-xs text-slate-600">
                {i.answerSource === "source-key"
                  ? result.status === "correct" || result.status === "incorrect"
                    ? "Đã đối chiếu nguồn; cách diễn đạt khác có thể vẫn hợp lệ."
                    : "Trích phụ lục; chưa có phê duyệt chấm tự động."
                  : i.answerSource === "open-ended"
                    ? "Một cách trả lời có thể dùng; không phải đáp án duy nhất."
                    : "Đề xuất hiệu đính; chưa được nghiệm thu."}
              </p>
            </>
          ) : (
            <p>Đã lưu câu trả lời. Dạng bài này cần tự đánh giá hoặc giáo viên nhận xét.</p>
          )}
        </div>
      )}
    </article>
  );
}
