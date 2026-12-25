import type { LessonV2 } from "@/core/curriculum/lesson-v2";
import type { Approval } from "@/core/curriculum/exercise-policy";
import type { LessonPresentation } from "@/core/curriculum/presentation";
import type { ReadingAudio } from "@/core/curriculum/reading-karaoke";
import type { ContextAudio } from "@/core/curriculum/context-audio";
import type { ExternalAudioCredit } from "@/core/curriculum/external-audio-server";

export type CandidateLabel = "approved" | "shared" | "synthetic" | "external";

export type PlayMode = "idle" | "passage" | "single";

export interface AdaptiveLessonRendererProps {
  lesson: LessonV2;
  audio?: ReadingAudio;
  fullTrack?: string;
  candidateClips?: Record<string, string>;
  candidateLabels?: Record<string, CandidateLabel>;
  externalCredits?: Record<string, ExternalAudioCredit>;
  contextAudio?: Record<string, ContextAudio>;
  preview?: boolean;
  approvals?: Record<string, Approval>;
  presentation?: LessonPresentation;
  notes?: Record<string, string>;
  approvedCorrectionIds?: string[];
}

export const PRIMARY_BUTTON_CLASS =
  "min-h-12 rounded-xl bg-blue-700 px-4 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2";

export const SECONDARY_BUTTON_CLASS =
  "min-h-11 rounded-xl border border-slate-300 bg-white px-3 text-sm font-medium hover:bg-blue-50 focus-visible:outline-2";
