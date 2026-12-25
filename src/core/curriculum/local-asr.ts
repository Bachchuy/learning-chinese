// Restricted pilot orthographic variants; do not equate homophones or strip letters/digits.
const variants: Record<string, string> = { 嗎: "吗", 難: "难", 漢: "汉", 語: "语" };
export const normalizePilotTranscript = (s: string) =>
  Array.from(s.normalize("NFKC").replace(/[\s\p{P}]/gu, ""), (c) =>
    Object.hasOwn(variants, c) ? variants[c] : c
  ).join("");
export function comparePilotTranscript(
  transcript: string,
  target: string
): "match" | "different" | "unavailable" {
  const actual = normalizePilotTranscript(transcript),
    expected = normalizePilotTranscript(target);
  return !actual || !expected ? "unavailable" : actual === expected ? "match" : "different";
}
