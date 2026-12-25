import type { RefObject } from "react";
import { extraNotes, lessonTwoNotes, lessonTwoWords, nasalFinals } from "@/core/curriculum/lesson-two";
import { GrammarPattern } from "../GrammarPattern";
import { LessonTwoAudioButton, type SpeakFn } from "./LessonTwoControls";

type Props = {
  headingRef: RefObject<HTMLHeadingElement | null>;
  available: string[];
  playing: string | null;
  onSpeak: SpeakFn;
};

export function LessonTwoNotesSection({ headingRef, available, playing, onSpeak }: Props) {
  return (
    <>
      <h2 ref={headingRef} tabIndex={-1} className="text-xl font-semibold">
        注释 · Chú thích
      </h2>
      {lessonTwoNotes.map((n) => (
        <article key={n.title} className="space-y-2 rounded-lg border border-slate-200 p-4">
          <h3 className="font-semibold">{n.title}</h3>
          <p className="text-sm leading-6 text-slate-700">{n.text}</p>
          <p className="font-medium text-blue-800">{n.example}</p>
          <div className="flex flex-wrap gap-2">
            {n.title === "Vận mẫu mũi"
              ? nasalFinals.map((v) => (
                  <span key={v}>
                    <LessonTwoAudioButton
                      id={"final-" + v}
                      label={v}
                      available={available}
                      playing={playing}
                      onSpeak={onSpeak}
                    />
                  </span>
                ))
              : n.title.includes("轻声")
                ? [7, 6, 11, 13].map((i) => (
                    <span key={i}>
                      <LessonTwoAudioButton
                        id={"word-" + i}
                        label={lessonTwoWords[i][0]}
                        available={available}
                        playing={playing}
                        onSpeak={onSpeak}
                      />
                    </span>
                  ))
                : [1, 5, 3].map((i) => (
                    <span key={i}>
                      <LessonTwoAudioButton
                        id={"drill-half-" + i}
                        label={["hěn gāo", "hěn nán", "hěn dà", "hǎo ba", "nǐ hē", "nǐ lái"][i]}
                        available={available}
                        playing={playing}
                        onSpeak={onSpeak}
                      />
                    </span>
                  ))}
          </div>
        </article>
      ))}
      <h3 className="text-lg font-semibold">Giải thích bổ sung của nunepaho</h3>
      <GrammarPattern
        title="Câu miêu tả · 汉语不太难"
        formula={[
          { text: "Chủ ngữ", role: "subject" },
          { text: "Phó từ", role: "adverb" },
          { text: "Tính từ", role: "adjective" },
        ]}
        example={[
          { text: "汉语", role: "subject" },
          { text: "不太", role: "adverb" },
          { text: "难。", role: "adjective" },
        ]}
        pinyin="Hànyǔ bú tài nán."
        meaning="Tiếng Hán không khó lắm."
      />
      {extraNotes.map((n) => (
        <article key={n.title} className="rounded-lg border border-slate-200 p-4">
          <h4 className="font-semibold">{n.title}</h4>
          <p className="mt-2 text-sm text-slate-700">{n.text}</p>
          <p className="mt-2 text-blue-800">{n.example}</p>
        </article>
      ))}
    </>
  );
}
