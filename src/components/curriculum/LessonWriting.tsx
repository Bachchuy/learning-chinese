"use client";
import { useState } from "react";
import { Check, ChevronLeft, ChevronRight, PenLine, Volume2, X } from "lucide-react";
import { HanziWriterView } from "@/components/HanziWriterView";
type Word = { hanzi: string; pinyin?: string; meaning?: string };
type AudioProps = { onSpeak: (char: string) => void; canSpeak: (char: string) => boolean };
const control =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-3 text-sm font-medium hover:bg-slate-50 focus-visible:outline-2 disabled:opacity-40";

export function VocabularyWriting({
  word,
  onClose,
  onSpeak,
  canSpeak,
}: AudioProps & { word: Word; onClose: () => void }) {
  return (
    <div className="my-3 space-y-3 rounded-xl border border-blue-200 bg-white p-3 sm:p-5">
      <div className="flex items-center justify-between gap-2">
        <h3 className="font-semibold">Nét bút · {word.hanzi}</h3>
        <button
          type="button"
          className={control}
          aria-label="Đóng luyện viết từ mới"
          onClick={onClose}
        >
          <X className="size-4" aria-hidden="true" />
        </button>
      </div>
      <HanziWriterView key={word.hanzi} {...word} onSpeak={onSpeak} canSpeak={canSpeak} />
      <p className="text-xs text-slate-500">
        Chọn từng chữ trong từ để xem nét và luyện viết. Loa chỉ bật khi có bản thu riêng đúng chữ.
      </p>
    </div>
  );
}

export function LessonWriting({
  characters,
  words,
  onSpeak,
  canSpeak,
  completed,
  onComplete,
  onFinished,
}: AudioProps & {
  characters: readonly string[];
  words: readonly Word[];
  completed: readonly string[];
  onComplete: (char: string) => void;
  onFinished: () => void;
}) {
  const [index, setIndex] = useState(0);
  const char = characters[index];
  const nextIndex = characters.findIndex((c, i) => i > index && !completed.includes(c));
  const pendingIndex = characters.findIndex((c) => !completed.includes(c));
  const target = nextIndex >= 0 ? nextIndex : pendingIndex;
  const direct = words.find((w) => w.hanzi === char);
  const examples = words.filter((w) => w.hanzi !== char && w.hanzi.includes(char));
  return (
    <div className="space-y-5" data-lesson-writing>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <PenLine className="size-5 text-blue-700" aria-hidden="true" />
          <p className="font-semibold">写汉字 · Luyện viết từng chữ</p>
        </div>
        <span className="text-sm font-medium tabular-nums text-blue-700" role="status">
          Đã viết đúng {completed.filter((c) => characters.includes(c)).length}/{characters.length}{" "}
          chữ
        </span>
      </div>
      <p className="text-sm leading-6 text-slate-600">
        Xem thứ tự nét, tập viết theo từng nét rồi tự viết trong ô kẻ. Hoàn thành một lượt kiểm tra
        nét sẽ đánh dấu chữ đã luyện.
      </p>
      <div className="grid grid-cols-6 gap-2 sm:grid-cols-11">
        {characters.map((c, i) => (
          <button
            type="button"
            key={c}
            aria-label={"Chọn chữ " + c}
            aria-pressed={i === index}
            onClick={() => setIndex(i)}
            className={`relative flex min-h-12 items-center justify-center rounded-lg border text-xl font-semibold focus-visible:outline-2 ${i === index ? "border-blue-700 bg-blue-100 text-blue-800" : "border-slate-200 bg-white hover:bg-slate-50"}`}
          >
            {c}
            {completed.includes(c) && (
              <Check
                className="absolute right-0.5 top-0.5 size-3 text-emerald-700"
                aria-label="Đã luyện"
              />
            )}
          </button>
        ))}
      </div>
      <div className="rounded-xl border border-slate-200 p-3 sm:p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h3 lang="zh-Hans" className="hanzi text-3xl font-bold text-blue-800">
            {char}
          </h3>
          <span className="text-sm text-slate-500">
            Chữ {index + 1}/{characters.length}
          </span>
        </div>
        <HanziWriterView
          key={char}
          hanzi={char}
          pinyin={direct?.pinyin}
          meaning={direct?.meaning}
          onSpeak={onSpeak}
          canSpeak={canSpeak}
          onQuizComplete={onComplete}
          onContinue={() => {
            if (target >= 0) setIndex(target);
            else onFinished();
          }}
          continueLabel={
            target >= 0 ? "Tiếp theo: " + characters[target] : "Hoàn thành · Sang kiểm tra"
          }
        />
        {examples.length > 0 && (
          <div className="mt-4 border-t border-slate-200 pt-3">
            <p className="mb-2 text-xs font-semibold text-slate-600">Từ chứa chữ này</p>
            <div className="flex flex-wrap gap-2">
              {examples.map((w) => (
                <div
                  key={w.hanzi}
                  className="flex items-center gap-2 rounded-lg border border-slate-200 p-2 text-sm"
                >
                  <span lang="zh-Hans" className="font-semibold">
                    {w.hanzi}
                  </span>
                  <span className="text-xs text-slate-600">{w.pinyin}</span>
                  {canSpeak(w.hanzi) && (
                    <button
                      type="button"
                      className="flex size-9 items-center justify-center rounded-md text-blue-700 hover:bg-blue-50 focus-visible:outline-2"
                      aria-label={"Nghe từ " + w.hanzi}
                      onClick={() => onSpeak(w.hanzi)}
                    >
                      <Volume2 className="size-4" aria-hidden="true" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          className={control}
          disabled={index === 0}
          onClick={() => setIndex((i) => i - 1)}
        >
          <ChevronLeft className="size-4" aria-hidden="true" /> Chữ trước
        </button>
        <button
          type="button"
          className={control}
          disabled={index === characters.length - 1}
          onClick={() => setIndex((i) => i + 1)}
        >
          Chữ tiếp theo <ChevronRight className="size-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
