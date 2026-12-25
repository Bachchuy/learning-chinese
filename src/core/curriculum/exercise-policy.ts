import type { LessonBlock, LessonItem, Choice } from "./lesson-v2";

export type ExerciseMode = "ordering" | "choice" | "slots" | "free";
export type ExercisePlan = { mode: ExerciseMode; slots: number; choices: Choice[] };
export type Approval = {
  itemId: string;
  mode: "ordering" | "choice" | "slots";
  expected: string[][];
  sourcePage: number;
  fingerprint: string;
};
export type ExerciseResult = {
  status: "incomplete" | "reference" | "saved" | "correct" | "incorrect";
  reference: string[];
};
const norm = (s: string) => s.normalize("NFC").trim();
export function promptText(i: LessonItem) {
  return i.prompt ?? i.hanzi ?? i.title ?? "";
}
export function blankCount(i: LessonItem) {
  return (promptText(i).match(/_{2,}|＿{2,}/g) ?? []).length;
}
export function exercisePlan(b: LessonBlock, i: LessonItem): ExercisePlan {
  const choices = i.options ?? b.wordBank ?? [],
    n = blankCount(i);
  const unique = new Set(choices.map((c) => c.id)).size === choices.length;
  if (
    b.format === "ordering" &&
    choices.length > 1 &&
    unique &&
    choices.every((c) => c.text.trim())
  )
    return { mode: "ordering", slots: choices.length, choices };
  if (b.format === "multiple-choice" && choices.length > 1 && unique)
    return { mode: "choice", slots: Math.max(1, n), choices };
  if (["cloze", "word-bank", "dialogue-completion"].includes(b.format) && n > 0 && n <= 32)
    return { mode: "slots", slots: n, choices: unique ? choices : [] };
  return { mode: "free", slots: 1, choices: unique ? choices : [] };
}
// A provenance label alone is not approval. Bind approval to exact prompt,
// format, options, bank, answer and page so edits invalidate the gate.
export function exerciseFingerprint(b: LessonBlock, i: LessonItem) {
  return JSON.stringify([
    b.id,
    b.format,
    i.id,
    i.page,
    promptText(i),
    i.readingRef ?? null,
    i.options ?? null,
    b.wordBank ?? null,
    i.answer ?? null,
    i.answerSource ?? null,
    i.answerPage ?? null,
  ]);
}
export function completeResponse(plan: ExercisePlan, response: readonly string[]) {
  if (response.length !== plan.slots || response.some((x) => !norm(x))) return false;
  if (plan.mode === "ordering" || plan.mode === "choice") {
    const ids = new Set(plan.choices.map((c) => c.id));
    if (response.some((x) => !ids.has(x))) return false;
    if (plan.mode === "ordering" && new Set(response).size !== response.length) return false;
  }
  return true;
}
// An approval cannot add alternatives absent from the checked source key.
function matchesOfficialKey(plan: ExercisePlan, key: string[], expected: string[][]) {
  if (key.length !== plan.slots) return false;
  const ids = new Set(plan.choices.map((c) => c.id));
  if (
    plan.mode === "ordering" &&
    (new Set(key).size !== key.length || key.some((k) => !ids.has(k)))
  )
    return false;
  return key.every((k, n) => {
    const allowed = (plan.mode === "slots" ? k.split(/[\/／]/) : [k]).map(norm).filter(Boolean);
    if (!allowed.length) return false;
    const approved = expected[n].map(norm);
    if (plan.mode !== "slots" && (approved.length !== 1 || approved.some((x) => !ids.has(x))))
      return false;
    return allowed.every((x) => approved.includes(x)) && approved.every((x) => allowed.includes(x));
  });
}
export function evaluateExercise(
  b: LessonBlock,
  i: LessonItem,
  response: readonly string[],
  approval?: Approval
): ExerciseResult {
  const plan = exercisePlan(b, i);
  const reference = i.answerSource !== "none" ? (i.answer ?? []).filter((x) => norm(x)) : [];
  if (!completeResponse(plan, response)) return { status: "incomplete", reference: [] };
  if (!reference.length) return { status: "saved", reference: [] };
  const valid =
    approval &&
    plan.mode !== "free" &&
    i.answerSource === "source-key" &&
    Number.isInteger(i.answerPage) &&
    i.answerPage === approval.sourcePage &&
    i.id === approval.itemId &&
    approval.fingerprint === exerciseFingerprint(b, i) &&
    approval.mode === plan.mode &&
    Array.isArray(approval.expected) &&
    approval.expected.length === plan.slots &&
    approval.expected.every(
      (a) => Array.isArray(a) && a.length > 0 && a.every((x) => typeof x === "string" && norm(x))
    ) &&
    matchesOfficialKey(plan, reference, approval.expected);
  if (!valid) return { status: "reference", reference };
  const correct = response.every((x, n) => approval.expected[n].some((a) => norm(a) === norm(x)));
  return { status: correct ? "correct" : "incorrect", reference };
}
