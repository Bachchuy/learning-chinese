import type { Candidate } from "./alignment-candidate";

// Conservative endpoint trim, not a speech detector. Never remove internal gaps,
// never inspect prompt/expected tone, keep 120 ms context. Only trim long quiet edges.
export function prepareAlignmentInput(pcm: Float32Array, rate = 16000) {
  if (rate !== 16000 || pcm.length < 4000 || pcm.length > 128000 || !pcm.every(Number.isFinite))
    throw Error("Invalid alignment PCM");
  const hop = 320,
    levels: number[] = [];
  for (let i = 0; i < pcm.length; i += hop) {
    const end = Math.min(pcm.length, i + hop);
    let e = 0;
    for (let j = i; j < end; j++) e += pcm[j] * pcm[j];
    levels.push(Math.sqrt(e / (end - i)));
  }
  const threshold = Math.max(0.003, Math.max(...levels) * 0.03);
  const runs: number[] = [];
  for (let i = 0; i + 2 < levels.length; i++)
    if (levels.slice(i, i + 3).every((v) => v >= threshold)) runs.push(i);
  if (!runs.length) return { pcm, offset: 0 };
  const first = runs[0] * hop,
    last = Math.min(pcm.length, (runs.at(-1)! + 3) * hop);
  const margin = 1920,
    minTrim = 3200;
  const a = first - margin >= minTrim ? first - margin : 0,
    b = pcm.length - last - margin >= minTrim ? last + margin : pcm.length;
  if (b - a < 4000) return { pcm, offset: 0 };
  return { pcm: pcm.subarray(a, b), offset: a / rate };
}

export function restoreAlignment(
  candidate: Candidate,
  offset: number,
  duration: number
): Candidate {
  if (
    !Number.isFinite(offset) ||
    offset < 0 ||
    !Number.isFinite(duration) ||
    duration > 8 ||
    offset + candidate.duration > duration + 0.001
  )
    throw Error("Invalid alignment timebase");
  const map = (items: Candidate["words"]) =>
    items.map((w) => ({ ...w, start: w.start + offset, end: Math.min(duration, w.end + offset) }));
  return { ...candidate, words: map(candidate.words), phones: map(candidate.phones), duration };
}
