"use client";

import { useState } from "react";
import Link from "next/link";
import { BookMarked, CheckCircle2, Loader2 } from "lucide-react";
import { saveLessonVocabToDeck } from "@/server/actions/curriculum";

type SaveResult = { deckId: string; deckName: string; addedCount: number; totalVocab: number };

export function SaveVocabToFsrsButton({
  lessonKey,
  lessonTitle,
  vocabCount,
}: {
  lessonKey: string;
  lessonTitle: string;
  vocabCount: number;
}) {
  const [loading, setLoading] = useState(false);
  const [saved, setSaved] = useState<SaveResult | null>(null);
  const [requiresAuth, setRequiresAuth] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (vocabCount <= 0) return null;

  async function handleSave() {
    setLoading(true);
    setError(null);
    setRequiresAuth(false);
    try {
      const res = await saveLessonVocabToDeck(lessonKey);
      if (res.success) {
        setSaved({
          deckId: res.deckId,
          deckName: res.deckName,
          addedCount: res.addedCount,
          totalVocab: res.totalVocab,
        });
      } else if (res.requiresAuth) {
        setRequiresAuth(true);
      } else {
        setError(res.error);
      }
    } catch {
      setError("Không thể lưu từ mới lúc này. Vui lòng thử lại.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <section
      aria-label="Lưu từ mới vào bộ thẻ FSRS"
      className="rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] px-4 py-3 text-sm text-slate-700"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0 space-y-1">
          <p className="font-semibold text-slate-900">Từ mới bài học ({vocabCount} từ)</p>
          <p className="text-xs text-slate-600">
            Lưu vào bộ thẻ cá nhân để ôn tập ngay bằng lịch FSRS cho bài {lessonTitle}.
          </p>
        </div>
        {saved ? (
          <div className="flex flex-wrap items-center gap-2" role="status" aria-live="polite">
            <span className="inline-flex items-center gap-1.5 font-medium text-emerald-800">
              <CheckCircle2 className="size-4 shrink-0" />
              Đã lưu {saved.totalVocab} từ vào {saved.deckName}
              {saved.addedCount === 0 ? " (đã có sẵn)" : ""}
            </span>
            <Link
              href={`/review?deckId=${encodeURIComponent(saved.deckId)}`}
              className="inline-flex min-h-11 items-center rounded-xl bg-[#1D4ED8] px-4 font-semibold text-white hover:bg-blue-800 focus-visible:outline-2 focus-visible:outline-offset-2"
            >
              Ôn ngay với FSRS
            </Link>
          </div>
        ) : (
          <button
            type="button"
            disabled={loading}
            onClick={() => void handleSave()}
            className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-[#1D4ED8] px-4 font-semibold text-white hover:bg-blue-800 disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2"
          >
            {loading ? (
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
            ) : (
              <BookMarked className="size-4" aria-hidden="true" />
            )}
            {loading ? "Đang lưu…" : "Lưu từ mới vào FSRS"}
          </button>
        )}
      </div>
      {requiresAuth && (
        <p className="mt-2 text-sm text-amber-800" role="status" aria-live="polite">
          Vui lòng{" "}
          <Link href="/account" className="font-semibold underline">
            đăng nhập
          </Link>{" "}
          để lưu từ mới vào bộ thẻ FSRS.
        </p>
      )}
      {error && (
        <p className="mt-2 text-sm text-red-700" role="alert">
          {error}
        </p>
      )}
    </section>
  );
}
