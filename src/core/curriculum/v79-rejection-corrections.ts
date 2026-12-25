import type { LessonV2 } from "./lesson-v2";
import type { ReadingAudio } from "./reading-karaoke";

type Correction = {
  tag: string;
  itemId: string;
  correctedHanzi: string;
  correctedPinyin: string;
  correctedWindowMs: [number, number];
  karaokeTokens: ReadingAudio["cues"][number]["tokens"];
  mfaDualValid?: boolean;
  mergedContinuationIds?: string[];
};
type CorrectionManifest = {
  kind: string;
  status: string;
  sourceAudioModified: boolean;
  v77Modified: boolean;
  v78Modified: boolean;
  humanApproved: boolean;
  timingGold: boolean;
  items: Correction[];
  count: number;
};
type Approval = {
  kind: string;
  version: number;
  correctionManifestSha256: string;
  items: Array<{
    tag: string;
    itemId: string;
    decision: string;
    decidedAt: string;
    approvalScope: string;
  }>;
};
type Sidecar = {
  schemaVersion: number;
  lessonKey: string;
  sourceSha256: string;
  firstVocabularyMs?: number | null;
  cues: Cue[];
};
type Cue = {
  itemId: string;
  startMs: number;
  endMs: number;
  tokens: ReadingAudio["cues"][number]["tokens"];
};
export type V79Merged = { lesson: LessonV2; sidecar: Sidecar; approvedCorrectionIds: string[] };
const hanziOnly = (s: string) =>
  Array.from(s)
    .filter((c) => /\p{Script=Han}/u.test(c))
    .join("");
const validNum = (n: unknown) => typeof n === "number" && Number.isFinite(n) && n >= 0;
const pinyinCompact = (s: string) =>
  s
    .normalize("NFC")
    .toLowerCase()
    .replace(/[^\p{L}]/gu, "");
const lessonTag = (lessonKey: string) => {
  const m = /^hanyu\/v([1-6])\/l([1-9][0-9]?)$/.exec(lessonKey);
  return m ? `v${m[1]}-l${m[2]}` : null;
};
export function mergeApprovedV79Corrections(
  lesson: LessonV2,
  sidecarRaw: unknown,
  correctionRaw: unknown,
  approvalRaw: unknown,
  sourceSha256: string,
  correctionManifestSha256: string
): V79Merged | undefined {
  const side = sidecarRaw as Partial<Sidecar>;
  const manifest = correctionRaw as Partial<CorrectionManifest>;
  const approval = approvalRaw as Partial<Approval>;
  const tag = lessonTag(lesson.lessonKey);
  if (
    !tag ||
    side.schemaVersion !== 1 ||
    side.lessonKey !== lesson.lessonKey ||
    side.sourceSha256 !== sourceSha256 ||
    !Array.isArray(side.cues)
  )
    return;
  if (
    manifest.kind !== "v79-eight-rejection-corrections" ||
    manifest.status !== "USER_REJECTED_CUES_CORRECTED_FOR_FOCUSED_REVIEW_ONLY" ||
    manifest.sourceAudioModified ||
    manifest.v77Modified ||
    manifest.v78Modified ||
    manifest.humanApproved ||
    manifest.timingGold ||
    manifest.count !== 8 ||
    !Array.isArray(manifest.items)
  )
    return;
  if (
    approval.kind !== "v79-human-integration-approval" ||
    approval.correctionManifestSha256 !== correctionManifestSha256 ||
    !Array.isArray(approval.items)
  )
    return;
  const decisions = new Map(approval.items.map((x) => [x.tag + "|" + x.itemId, x]));
  const corrections = manifest.items.filter((x) => x.tag === tag);
  if (!corrections.length) return;
  if (corrections.some((x) => !x.correctedHanzi || !x.correctedPinyin)) return;
  if (
    corrections.some((x) => {
      const d = decisions.get(x.tag + "|" + x.itemId);
      return !d || d.decision !== "APPROVE" || !d.approvalScope || !d.decidedAt;
    })
  )
    return;
  const byId = new Map(corrections.map((x) => [x.itemId, x]));
  const mergedIds = new Set(corrections.flatMap((x) => x.mergedContinuationIds ?? []));
  const correctedLesson: LessonV2 = {
    ...lesson,
    blocks: lesson.blocks.map((block) =>
      block.kind !== "reading"
        ? block
        : {
            ...block,
            items: block.items
              .filter((item) => !mergedIds.has(item.id))
              .map((item) => {
                const x = byId.get(item.id);
                return x ? { ...item, hanzi: x.correctedHanzi, pinyin: x.correctedPinyin } : item;
              }),
          }
    ),
  };
  const correctedItems = new Map(
    correctedLesson.blocks
      .filter((b) => b.kind === "reading")
      .flatMap((b) => b.items.map((i) => [i.id, i] as const))
  );
  const correctedCues: Cue[] = [];
  const ids = new Set<string>();
  for (const value of side.cues) {
    if (!value || typeof value !== "object") continue;
    const old = value as Cue;
    const x = byId.get(old.itemId);
    const item = correctedItems.get(old.itemId);
    if (!item || ids.has(old.itemId) || mergedIds.has(old.itemId)) continue;
    const source = x
      ? {
          itemId: x.itemId,
          startMs: x.correctedWindowMs[0],
          endMs: x.correctedWindowMs[1],
          tokens: x.karaokeTokens,
        }
      : old;
    const expected = hanziOnly(item.hanzi ?? "");
    let previous = source.startMs;
    const tokenPinyin = Array.isArray(source.tokens)
      ? pinyinCompact(source.tokens.map((t) => t?.pinyin ?? "").join(""))
      : "";
    const pinyinMatches = tokenPinyin === pinyinCompact(item.pinyin ?? "");
    const valid =
      Array.isArray(source.tokens) &&
      source.tokens.length > 0 &&
      !(x && x.mfaDualValid === false) &&
      source.tokens.map((t) => t.text).join("") === expected &&
      pinyinMatches &&
      source.tokens.every(
        (t, k) =>
          typeof t.text === "string" &&
          t.text === expected[k] &&
          validNum(t.startMs) &&
          validNum(t.endMs) &&
          t.startMs >= previous &&
          t.endMs > t.startMs &&
          t.endMs <= source.endMs &&
          (previous = t.endMs) >= 0
      );
    correctedCues.push({
      itemId: old.itemId,
      startMs: source.startMs,
      endMs: source.endMs,
      tokens: valid
        ? source.tokens.map((t) => ({
            text: t.text,
            pinyin: t.pinyin,
            startMs: t.startMs,
            endMs: t.endMs,
          }))
        : [],
    });
    ids.add(old.itemId);
  }
  if (!correctedCues.length) return;
  return {
    lesson: correctedLesson,
    sidecar: { ...(side as Sidecar), cues: correctedCues },
    approvedCorrectionIds: corrections.map((x) => x.itemId),
  };
}
