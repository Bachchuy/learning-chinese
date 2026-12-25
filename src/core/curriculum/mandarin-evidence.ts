import type { Candidate } from "./alignment-candidate";
import { phoneticTarget, summarizeSyllable } from "./phonetic-analysis";
import type { PitchTrace, SignalQuality } from "./pitch-analysis";

export type ContentState = "unchecked" | "checking" | "match" | "different" | "unavailable";
export type GateState =
  | "audio-quality"
  | "content-unchecked"
  | "content-checking"
  | "content-different"
  | "content-unavailable"
  | "content-match";

// A transcript match is permission to inspect candidate boundaries, never a pronunciation verdict.
export function speechGate(
  quality: SignalQuality,
  content: ContentState
): { state: GateState; allowAlignment: boolean } {
  if (
    quality.issues.length ||
    !Number.isFinite(quality.duration) ||
    quality.duration <= 0 ||
    quality.duration > 8
  )
    return { state: "audio-quality", allowAlignment: false };
  if (content !== "match") return { state: `content-${content}`, allowAlignment: false };
  return { state: "content-match", allowAlignment: true };
}

export type EvidenceState = "candidate" | "descriptive" | "uncertain" | "insufficient" | "hold";
export type MandarinEvidence = {
  version: 1;
  gate: GateState;
  alignment: EvidenceState;
  pitch: EvidenceState;
  scoringAllowed: false;
  syllables: {
    hanzi: string;
    pinyin: string;
    expectedInitial: string;
    expectedFinal: string;
    expectedLexicalTone: number;
    expectedSurfaceTone: number;
    expectationNote: string;
    initialEvidence: "hold";
    finalEvidence: "hold";
    toneEvidence: "hold";
    f0: ReturnType<typeof summarizeSyllable> | null;
  }[];
};

// No audio, posterior arrays, score, or mastery update. Linguistic expectation is
// not acoustic evidence. Whole-syllable F0 remains descriptive until nucleus
// identification and independent learner calibration are validated.
export function buildMandarinEvidence(input: {
  target: string;
  quality: SignalQuality;
  content: ContentState;
  alignment?: Candidate | null;
  pitch?: PitchTrace | null;
}): MandarinEvidence {
  const gate = speechGate(input.quality, input.content);
  const targets = phoneticTarget(input.target);
  const alignment =
    gate.allowAlignment &&
    targets &&
    input.alignment &&
    input.alignment.scoringAllowed === false &&
    input.alignment.words.map((w) => w.text).join("") === targets.map((t) => t.hanzi).join("") &&
    input.alignment.words.length === targets.length &&
    Math.abs(input.alignment.duration - input.quality.duration) <= 0.01
      ? input.alignment
      : null;
  const pitch =
    gate.state !== "audio-quality" &&
    input.pitch &&
    !input.pitch.quality.issues.length &&
    Math.abs(input.pitch.duration - input.quality.duration) <= 0.01 &&
    input.pitch.median !== null &&
    Number.isFinite(input.pitch.median) &&
    input.pitch.median > 0 &&
    input.pitch.voiced >= 0.2
      ? input.pitch
      : null;
  return {
    version: 1,
    gate: gate.state,
    alignment: alignment ? "candidate" : gate.allowAlignment ? "uncertain" : "insufficient",
    pitch: pitch ? "descriptive" : "insufficient",
    scoringAllowed: false,
    syllables: (targets ?? []).map((t, i) => ({
      hanzi: t.hanzi,
      pinyin: t.pinyin,
      expectedInitial: t.initial,
      expectedFinal: t.final,
      expectedLexicalTone: t.lexical,
      expectedSurfaceTone: t.surface,
      expectationNote: t.note,
      initialEvidence: "hold",
      finalEvidence: "hold",
      toneEvidence: "hold",
      f0: alignment && pitch ? summarizeSyllable(pitch, alignment.words[i]) : null,
    })),
  };
}
