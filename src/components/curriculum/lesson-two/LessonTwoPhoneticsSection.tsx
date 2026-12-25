import type { RefObject } from "react";
import { nasalFinals, nasalRows } from "@/core/curriculum/lesson-two";
import { PronunciationTable } from "../PronunciationTable";
import { LessonTwoAudioButton, LessonTwoDrillCell, type SpeakFn } from "./LessonTwoControls";

type Props = {
  headingRef: RefObject<HTMLHeadingElement | null>;
  available: string[];
  playing: string | null;
  onSpeak: SpeakFn;
};

export function LessonTwoPhoneticsSection({ headingRef, available, playing, onSpeak }: Props) {
  return (
    <>
      <h2 ref={headingRef} tabIndex={-1} className="text-xl font-semibold">
        语音 · Ngữ âm
      </h2>
      <div className="space-y-3 rounded-xl border border-slate-200 p-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-semibold">5 vận mẫu mũi · 韵母</h3>
          <LessonTwoAudioButton
            id="finals"
            label="Nghe cả nhóm"
            available={available}
            playing={playing}
            onSpeak={onSpeak}
          />
        </div>
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
          {nasalFinals.map((v) => (
            <LessonTwoDrillCell
              key={"final-" + v}
              id={"final-" + v}
              label={v}
              available={available}
              playing={playing}
              onSpeak={onSpeak}
            />
          ))}
        </div>
        <div className="grid grid-cols-2 gap-2 text-xs">
          <p className="rounded bg-blue-50 p-3">
            <strong>-n</strong> · an, en
            <br />
            Đầu lưỡi ở vùng lợi
          </p>
          <p className="rounded bg-emerald-50 p-3">
            <strong>-ng</strong> · ang, eng, ong
            <br />
            Gốc lưỡi hướng về ngạc mềm
          </p>
        </div>
      </div>
      <div className="space-y-3 rounded-xl border border-slate-200 p-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-semibold">49 âm tiết · 拼音</h3>
          <LessonTwoAudioButton
            id="combinations"
            label="Nghe cả bảng"
            available={available}
            playing={playing}
            onSpeak={onSpeak}
          />
        </div>
        <PronunciationTable
          finals={nasalFinals}
          rows={nasalRows}
          playing={playing}
          onSpeak={onSpeak}
          canSpeak={(id) => available.includes(id)}
          rowPrefix="row-"
          minWidth={440}
        />
      </div>
    </>
  );
}
