import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";

type Clip = { seconds: number; peakDb: number; meanDb: number; sha256: string; sources: { author: string; license: string; licenseUrl: string; source: string; word: string }[] };
const dir = join(process.cwd(), "public/audio/hanyu/v1/l1-native-v2");

test("all lesson clips are verified, credited and above the audio signal gate", () => {
  const clips = JSON.parse(readFileSync(join(dir, "credits.json"), "utf8")) as Record<string, Clip>;
  assert.deepEqual(Object.keys(clips).sort(), ["ni","hao","nihao","bai","ma","tone1","tone2","tone3","tone4","bp","dt","gk"].sort());
  for (const [name, clip] of Object.entries(clips)) {
    assert.ok(clip.seconds >= 0.65 && clip.seconds <= 6, name + " duration");
    assert.ok(clip.peakDb >= -20 && clip.peakDb <= -0.1 && clip.meanDb >= -40, name + " level");
    assert.equal(createHash("sha256").update(readFileSync(join(dir, name+".mp3"))).digest("hex"), clip.sha256);
    assert.equal(clip.sources.length, ["bp","dt","gk"].includes(name)?2:1);
    for (const s of clip.sources) {
      assert.ok(s.author && s.word && s.license.startsWith("CC BY") && s.licenseUrl.startsWith("https://creativecommons.org/") && s.source.startsWith("https://commons.wikimedia.org/wiki/File:"));
    }
  }
});
