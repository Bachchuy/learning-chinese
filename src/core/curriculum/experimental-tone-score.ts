export type ExperimentalScore = {
  experimentalToneIndex: number | null;
  syllables: { i: number; hanzi: string; estimatedToneCorrectness: number }[];
  eligible: number;
  total: number;
  scoringAllowed: false;
  releaseAllowed: false;
};
export function parseExperimentalScore(raw: unknown, target: string): ExperimentalScore {
  const chars = Array.from(target);
  if (!raw || typeof raw !== "object") throw Error("Invalid result");
  const r = raw as Record<string, unknown>;
  const valid = (n: unknown): n is number =>
    typeof n === "number" && Number.isFinite(n) && n >= 0 && n <= 100;
  if (
    r.scoringAllowed !== false ||
    r.releaseAllowed !== false ||
    r.target !== target ||
    r.total !== chars.length ||
    !Array.isArray(r.syllables) ||
    r.eligible !== r.syllables.length ||
    r.syllables.length > chars.length
  )
    throw Error("Invalid result");
  const seen = new Set<number>();
  const syllables = r.syllables.map((v: unknown) => {
    if (!v || typeof v !== "object") throw Error("Invalid syllable");
    const s = v as Record<string, unknown>,
      i = s.i;
    if (
      typeof i !== "number" ||
      !Number.isInteger(i) ||
      i < 0 ||
      i >= chars.length ||
      seen.has(i) ||
      s.hanzi !== chars[i] ||
      !valid(s.estimatedToneCorrectness)
    )
      throw Error("Invalid syllable");
    seen.add(i);
    return { i, hanzi: chars[i], estimatedToneCorrectness: s.estimatedToneCorrectness };
  });
  const score = r.experimentalToneIndex;
  if (syllables.length === chars.length && chars.length) {
    if (
      !valid(score) ||
      Math.abs(
        score - syllables.reduce((a, s) => a + s.estimatedToneCorrectness, 0) / chars.length
      ) > 0.02
    )
      throw Error("Invalid total");
  } else if (score !== null) throw Error("Incomplete score");
  return {
    experimentalToneIndex: score as number | null,
    syllables,
    eligible: syllables.length,
    total: chars.length,
    scoringAllowed: false,
    releaseAllowed: false,
  };
}
