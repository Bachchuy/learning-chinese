import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { AdaptiveLessonRenderer } from "@/components/curriculum/AdaptiveLessonRenderer";
import { SaveVocabToFsrsButton } from "@/components/curriculum/SaveVocabToFsrsButton";
import { loadHanyuReleaseLesson } from "@/core/curriculum/hanyu-release";

export default function Page(props: { params: Promise<{ volume: string; lesson: string }> }) {
  return (
    <Suspense fallback={<p className="p-6">Đang mở bài học…</p>}>
      <Content params={props.params} />
    </Suspense>
  );
}

async function Content({ params }: { params: Promise<{ volume: string; lesson: string }> }) {
  await connection();
  const { volume: vs, lesson: ls } = await params;
  if (!/^[1-6]$/.test(vs) || !/^\d{1,2}$/.test(ls)) notFound();
  const loaded = await loadHanyuReleaseLesson(
    Number(vs),
    Number(ls),
    process.env.NEXT_PUBLIC_CURRICULUM_MEDIA_BASE_URL ?? ""
  );
  if (!loaded) notFound();

  const candidateClips = Object.fromEntries(
    Object.entries(loaded.clips).map(([id, c]) => [id, c.src])
  );
  const candidateLabels: Record<string, "approved"> = Object.fromEntries(
    Object.entries(loaded.clips).map(([id]) => [id, "approved"])
  );
  const vocabCount = loaded.lesson.blocks
    .filter((b) => b.kind === "vocabulary")
    .reduce((count, b) => count + b.items.length, 0);

  return (
    <div className="mx-auto max-w-5xl space-y-4">
      <SaveVocabToFsrsButton
        lessonKey={loaded.lesson.lessonKey}
        lessonTitle={loaded.lesson.titleVi || loaded.lesson.titleHanzi}
        vocabCount={vocabCount}
      />
      <AdaptiveLessonRenderer
        lesson={loaded.lesson}
        audio={loaded.audio}
        approvedCorrectionIds={loaded.approvedCorrectionIds}
        candidateClips={candidateClips}
        candidateLabels={candidateLabels}
        presentation={loaded.presentation}
        notes={loaded.notes}
        approvals={loaded.approvals}
      />
    </div>
  );
}
