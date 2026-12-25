export type Interval = { text: string; start: number; end: number };
export type Candidate = {
  words: Interval[];
  phones: Interval[];
  duration: number;
  elapsedMs: number;
  totalMs: number;
  scoringAllowed: false;
};
export function validateAlignment(input: unknown, target: string, duration: number): Candidate {
  if (
    !input ||
    typeof input !== "object" ||
    !Number.isFinite(duration) ||
    duration <= 0 ||
    duration > 8
  )
    throw Error("Invalid result");
  const r = input as {
    ok?: boolean;
    tiers?: { name: string; intervals: Interval[] }[];
    elapsedMs: number;
    totalMs: number;
    duration: number;
  };
  if (
    !r.ok ||
    !Array.isArray(r.tiers) ||
    !Number.isFinite(r.duration) ||
    Math.abs(r.duration - duration) > 0.01 ||
    !Number.isFinite(r.elapsedMs) ||
    !Number.isFinite(r.totalMs)
  )
    throw Error("Invalid result");
  function tier(name: string) {
    const list = r.tiers!.find((t) => t.name === name)?.intervals;
    if (!Array.isArray(list) || list.length > 500) throw Error("Missing tier");
    let end = 0;
    const out: Interval[] = [];
    for (const i of list) {
      if (
        typeof i.text !== "string" ||
        !Number.isFinite(i.start) ||
        !Number.isFinite(i.end) ||
        i.start < 0 ||
        i.end <= i.start ||
        i.start < end - 0.0001 ||
        i.end > duration + 0.025
      )
        throw Error("Invalid interval");
      end = i.end;
      if (i.text) out.push({ ...i, end: Math.min(i.end, duration) });
    }
    return out;
  }
  const words = tier("words"),
    phones = tier("phones");
  if (
    words.map((w) => w.text).join("") !== target ||
    words.length !== Array.from(target).length ||
    !phones.length
  )
    throw Error("Coverage mismatch");
  return {
    words,
    phones,
    duration,
    elapsedMs: r.elapsedMs,
    totalMs: r.totalMs,
    scoringAllowed: false,
  };
}
