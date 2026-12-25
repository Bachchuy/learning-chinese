import { readFile } from "node:fs/promises";
import path from "node:path";
import { createHash } from "node:crypto";
export type ExternalAudioCredit = {
  author: string;
  sourceUrl: string;
  license: string;
  licenseUrl: string;
  modifications: string;
  sourceKind?: "pinyin-syllable";
};
const hex = /^[a-f0-9]{64}$/;
export async function externalAudioEntry(base: string, key: string) {
  if (!hex.test(key)) throw Error("invalid key");
  const dir = path.join(base, "v75c-audio-cmn");
  const manifest = JSON.parse(await readFile(path.join(dir, "manifest.json"), "utf8"));
  const e = manifest.items[key];
  if (
    !e ||
    e.status !== "staged" ||
    e.toneVerified !== false ||
    e.humanVerified !== false ||
    e.file !== key + ".wav" ||
    !(e.sourceKind === "pinyin-syllable"
      ? e.license === "CC BY-SA (version not specified upstream)" &&
        e.licenseUrl === "https://github.com/hugolpz/audio-cmn#license"
      : e.license === "CC BY-SA 3.0 US" &&
        e.licenseUrl === "https://creativecommons.org/licenses/by-sa/3.0/us/") ||
    !e.sourceUrl?.startsWith("https://github.com/hugolpz/audio-cmn/blob/") ||
    !e.author ||
    !e.modifications ||
    !e.evidence?.good ||
    e.evidence.peak < 0.9 ||
    e.evidence.minPeak < 0.25 ||
    e.evidence.llr < 5 ||
    e.evidence.score < -1.25
  )
    throw Error("invalid entry");
  if (typeof e.hanzi !== "string" || !e.hanzi) throw Error("invalid text");
  if (
    e.sourceKind === "pinyin-syllable" &&
    (e.hanzi.length !== 1 ||
      e.singleGate !== "explicit-tone-label+two-phonetic-decodes+strict-ZIPA+F0-screen" ||
      !/^[a-z]+[1-4]$/.test(e.tone) ||
      !e.source.path.endsWith("/cmn-" + e.tone + ".mp3") ||
      !e.source.path.startsWith("64k/syllabs/") ||
      e.pitchScreen?.passed !== true ||
      e.pitchScreen?.validated !== false ||
      e.pitchScreen?.expectedTone !== Number(e.tone.slice(-1)))
  )
    throw Error("invalid syllable evidence");
  if (
    e.sourceKind !== "pinyin-syllable" &&
    e.hanzi.length === 1 &&
    (e.singleGate !== "source-label+two-decodes+strict-ZIPA+F0-screen" ||
      e.pitchScreen?.passed !== true ||
      e.pitchScreen?.validated !== false ||
      ![1, 2, 3, 4].includes(e.pitchScreen?.expectedTone) ||
      !["exact", "source-labelled-unambiguous-homophone"].includes(e.recognitionMode))
  )
    throw Error("missing single-syllable evidence");
  const file = path.join(dir, e.file),
    bytes = await readFile(file);
  if (bytes.length !== e.bytes || createHash("sha256").update(bytes).digest("hex") !== e.sha256)
    throw Error("invalid bytes");
  return {
    entry: e,
    file,
    credit: {
      author: e.author,
      sourceUrl: e.sourceUrl,
      license: e.license,
      licenseUrl: e.licenseUrl,
      modifications: e.modifications,
      sourceKind: e.sourceKind,
    } as ExternalAudioCredit,
  };
}
export async function externalAudioRegistry(
  base: string,
  tag: string,
  lessonKey: string,
  sourceHash: string
) {
  if (!/^v[1-6]-l[1-9][0-9]?$/.test(tag)) throw Error("invalid tag");
  const r = JSON.parse(
    await readFile(path.join(base, "v75c-audio-cmn", "registry", tag + ".json"), "utf8")
  );
  if (r.lessonKey !== lessonKey || r.sourceSha256 !== sourceHash) throw Error("invalid registry");
  return r.references as Record<string, { key: string; hanzi: string; pinyin: string }>;
}
