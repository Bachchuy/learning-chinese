import { readFile } from "node:fs/promises";
import path from "node:path";
import type { LessonV2 } from "./lesson-v2";
import type { LessonPresentation } from "./presentation";
import type { Approval } from "./exercise-policy";
import { verifiedReadingAudio, type ReadingAudio } from "./reading-karaoke";

type Packed = {
  schemaVersion: 1;
  lesson: LessonV2;
  sidecar: unknown;
  approvedCorrectionIds: string[];
  presentation: LessonPresentation;
  notes: Record<string, string>;
  approvals: Record<string, Approval>;
};

type MediaManifest = {
  schemaVersion: 1;
  tracks: Record<string, { key: string; sha256: string; bytes: number }>;
  clips: Record<string, Record<string, { key: string; sha256: string; bytes: number; kind: string }>>;
};

export type ApprovedClip = { src: string; kind: "reading" | "vocabulary" };

export type HanyuReleaseLesson = {
  lesson: LessonV2;
  audio?: ReadingAudio;
  approvedCorrectionIds: string[];
  clips: Record<string, ApprovedClip>;
  presentation: LessonPresentation;
  notes: Record<string, string>;
  approvals: Record<string, Approval>;
};

const ranges = [
  [1, 15],
  [16, 30],
  [1, 10],
  [11, 20],
  [1, 13],
  [14, 26],
] as const;

const root = path.join(process.cwd(), "src/core/curriculum/hanyu-data");
let manifestPromise: Promise<MediaManifest> | undefined;

async function mediaManifest() {
  return (manifestPromise ??= (async () =>
    JSON.parse(await readFile(path.join(root, "media-manifest.json"), "utf8")))());
}

export async function loadHanyuReleaseLesson(
  volume: number,
  lessonNo: number,
  mediaBase: string
): Promise<HanyuReleaseLesson | undefined> {
  if (!Number.isInteger(volume) || volume < 1 || volume > 6 || !Number.isInteger(lessonNo)) {
    return;
  }
  const [min, max] = ranges[volume - 1];
  if (lessonNo < min || lessonNo > max) {
    return;
  }
  const tag = `v${volume}-l${lessonNo}`;
  const key = `hanyu/v${volume}/l${lessonNo}`;
  try {
    const packed = JSON.parse(
      await readFile(path.join(root, "lessons", `${tag}.json`), "utf8")
    ) as Packed;
    if (
      packed.schemaVersion !== 1 ||
      packed.lesson?.schemaVersion !== 2 ||
      packed.lesson.lessonKey !== key
    ) {
      return;
    }
    const manifest = await mediaManifest();
    const track = manifest.tracks[tag];
    if (
      !track ||
      !/^audio\/hanyu\/v[1-6]\/l\d+\.mp3$/.test(track.key) ||
      !mediaBase
    ) {
      return {
        lesson: packed.lesson,
        approvedCorrectionIds: packed.approvedCorrectionIds ?? [],
        clips: {},
        presentation: packed.presentation ?? {},
        notes: packed.notes ?? {},
        approvals: packed.approvals ?? {},
      };
    }
    const base = mediaBase.replace(/\/$/, "");
    const trackUrl = `${base}/${track.key}`;
    const audio = verifiedReadingAudio(packed.lesson, trackUrl, track.sha256, packed.sidecar);
    const clips: Record<string, ApprovedClip> = {};
    for (const [id, item] of Object.entries(
      (manifest.clips[tag] ?? {}) as Record<
        string,
        { key: string; sha256: string; bytes: number; kind: string }
      >
    )) {
      if (
        !/^[a-zA-Z0-9-]+$/.test(id) ||
        !/^clips\/hanyu\/v[1-6]-l\d+\/[a-zA-Z0-9-]+\.mp3$/.test(item.key) ||
        !Number.isSafeInteger(item.bytes) ||
        item.bytes <= 0 ||
        !/^[a-f0-9]{64}$/.test(item.sha256)
      ) {
        continue;
      }
      const kind = item.kind === "reading" ? "reading" : item.kind === "vocabulary" ? "vocabulary" : null;
      if (!kind) {
        continue;
      }
      clips[id] = { src: `${base}/${item.key}`, kind };
    }
    return {
      lesson: packed.lesson,
      audio,
      approvedCorrectionIds: packed.approvedCorrectionIds ?? [],
      clips,
      presentation: packed.presentation ?? {},
      notes: packed.notes ?? {},
      approvals: packed.approvals ?? {},
    };
  } catch {
    return;
  }
}

export function lessonRoute(volume: number, lessonNo: number) {
  return `/learn/hanyu/v/${volume}/${lessonNo}`;
}
