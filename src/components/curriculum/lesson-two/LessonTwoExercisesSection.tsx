import type { RefObject } from "react";
import { ArrowRight } from "lucide-react";
import { exerciseGroups, lessonTwoWords } from "@/core/curriculum/lesson-two";
import { lessonTwoPrimaryClass, type SourceExercises } from "./lesson-two-quiz";
import { OpenAnswer } from "./OpenAnswer";
import { LessonTwoAudioButton, LessonTwoDrillCell, type SpeakFn } from "./LessonTwoControls";

type Props = {
  headingRef: RefObject<HTMLHeadingElement | null>;
  source: SourceExercises | null;
  available: string[];
  playing: string | null;
  onSpeak: SpeakFn;
  onOpenWriting: () => void;
};

export function LessonTwoExercisesSection({
  headingRef,
  source,
  available,
  playing,
  onSpeak,
  onOpenWriting,
}: Props) {
  const textDrill = (id: "neutral" | "half" | "contrast", items: string[]) => (
    <div className="space-y-2">
      {id === "neutral" ? (
        <p className="text-sm text-slate-600">
          Nghe âm tiết cuối đọc nhẹ và ngắn; đọc lại từng cụm.
        </p>
      ) : id === "half" ? (
        <p className="text-sm text-slate-600">
          Chú ý âm tiết thanh 3 ở đầu cụm: giữ giọng thấp, không kéo đuôi lên.
        </p>
      ) : (
        <p className="text-sm text-slate-600">
          Nghe lần lượt bốn cụm trên mỗi hàng để phân biệt âm gần nhau.
        </p>
      )}
      {Array.from({ length: Math.ceil(items.length / 4) }, (_, row) => (
        <div key={row} className="grid grid-cols-2 gap-2 rounded-lg bg-slate-50 p-2 sm:grid-cols-4">
          {items.slice(row * 4, row * 4 + 4).map((v, i) => {
            const clipId = "drill-" + id + "-" + (row * 4 + i);
            return (
              <LessonTwoDrillCell
                key={clipId}
                id={clipId}
                label={v}
                available={available}
                playing={playing}
                onSpeak={onSpeak}
              />
            );
          })}
        </div>
      ))}
    </div>
  );

  return (
    <>
      <h2 ref={headingRef} tabIndex={-1} className="text-xl font-semibold">
        练习 · 8 nhóm bài tập
      </h2>
      {exerciseGroups.map((g, i) => (
        <details
          key={g.id}
          open={i === 0 ? true : undefined}
          className="space-y-3 rounded-xl border border-slate-200 p-3 sm:p-4"
        >
          <summary className="cursor-pointer font-semibold">
            {i + 1}. {g.title}
          </summary>
          <p className="text-sm text-slate-600">{g.description}</p>
          {i < 4 && (
            <LessonTwoAudioButton
              id={"exercise-" + g.id}
              label="Nghe cả nhóm"
              available={available}
              playing={playing}
              onSpeak={onSpeak}
            />
          )}
          {source && g.id === "tones" && (
            <div className="space-y-3">
              <p className="text-sm text-slate-600">
                Nghe đủ bốn thanh theo từng hàng, rồi đọc từ ví dụ ở cột cuối. Không phải mọi âm
                tiết trong bảng đều là từ có nghĩa.
              </p>
              <div className="overflow-x-auto">
                <div className="min-w-[340px] space-y-2">
                  <div className="grid grid-cols-5 gap-1 text-center text-xs font-semibold text-slate-600">
                    {["Thanh 1", "Thanh 2", "Thanh 3", "Thanh 4", "Từ ví dụ"].map((x) => (
                      <span key={x}>{x}</span>
                    ))}
                  </div>
                  {source.tones.map((row, j) => (
                    <div
                      key={j}
                      className="grid grid-cols-5 items-center gap-1 rounded-md bg-slate-50 p-1"
                    >
                      {row.map((v, k) => {
                        const clipId = "drill-tones-" + (j * 4 + k);
                        return (
                          <LessonTwoDrillCell
                            key={clipId}
                            id={clipId}
                            label={v}
                            available={available}
                            playing={playing}
                            onSpeak={onSpeak}
                          />
                        );
                      })}
                      <div className="flex flex-col items-center gap-1 text-center text-xs">
                        <span className="hanzi text-base font-semibold">
                          {j === 0 ? "他 / 她" : lessonTwoWords[source.toneWords[j]][0]}
                        </span>
                        <span>{lessonTwoWords[source.toneWords[j]][1]}</span>
                        <LessonTwoAudioButton
                          id={"word-" + source.toneWords[j]}
                          label={
                            "từ ví dụ " +
                            (j === 0 ? "他 / 她" : lessonTwoWords[source.toneWords[j]][0])
                          }
                          compact
                          available={available}
                          playing={playing}
                          onSpeak={onSpeak}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
          {source && g.id === "neutral" && textDrill("neutral", source.neutral)}
          {source && g.id === "half" && textDrill("half", source.half)}
          {source && g.id === "contrast" && textDrill("contrast", source.contrast)}
          {source && g.id === "read" && (
            <div className="space-y-4">
              <p className="text-sm text-slate-600">
                Đọc thành tiếng 10 từ/cụm từ, sau đó luyện ba đoạn hội thoại theo vai.
              </p>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
                {source.read.slice(0, 10).map((v, j) => (
                  <p
                    key={j}
                    lang="zh-Hans"
                    className="hanzi rounded-md bg-slate-50 p-3 text-center text-xl"
                  >
                    {v}
                  </p>
                ))}
              </div>
              {Array.from({ length: 3 }, (_, j) => (
                <div key={j} className="space-y-2 rounded-lg border border-slate-200 p-3">
                  <p className="text-xs font-semibold text-slate-500">Hội thoại {j + 1}</p>
                  {source.read.slice(10 + j * 2, 12 + j * 2).map((v) => (
                    <p key={v} lang="zh-Hans" className="hanzi text-xl">
                      {v}
                    </p>
                  ))}
                </div>
              ))}
            </div>
          )}
          {source && g.id === "answer" && (
            <div className="space-y-3">
              <p className="text-sm text-slate-600">
                Trả lời theo tình huống của bạn. Pinyin hoặc chữ Hán đều được.
              </p>
              {source.answer.map((v, j) => (
                <OpenAnswer key={j} {...v} />
              ))}
            </div>
          )}
          {source && g.id === "complete" && (
            <div className="space-y-3">
              <p className="text-sm text-slate-600">
                Đọc câu đáp của B và viết câu còn thiếu của A.
              </p>
              {source.complete.map((v, j) => (
                <OpenAnswer key={j} {...v} context={"Viết lượt lời A"} />
              ))}
            </div>
          )}
          {g.id === "write" && (
            <button type="button" className={lessonTwoPrimaryClass} onClick={onOpenWriting}>
              Mở luyện viết 11 chữ <ArrowRight className="size-4" />
            </button>
          )}
        </details>
      ))}
    </>
  );
}
