import { Volume2 } from "lucide-react";
import type { LessonBlock, LessonItem } from "@/core/curriculum/lesson-v2";
import type { ContextAudio } from "@/core/curriculum/context-audio";
import type { ExternalAudioCredit } from "@/core/curriculum/external-audio-server";
import { GrammarPattern } from "../GrammarPattern";
import { HanziWriterView } from "@/components/HanziWriterView";
import { ContextAudioCard } from "./ContextItem";
import { SECONDARY_BUTTON_CLASS, type CandidateLabel } from "./types";

export function AdaptiveBlockItem({
  block,
  item,
  preview,
  candidateClips,
  candidateLabels,
  externalCredits,
  contextAudio,
  onPlayCandidate,
  onPlayContext,
}: {
  block: LessonBlock;
  item: LessonItem;
  preview: boolean;
  candidateClips: Record<string, string>;
  candidateLabels: Record<string, CandidateLabel>;
  externalCredits: Record<string, ExternalAudioCredit>;
  contextAudio: Record<string, ContextAudio>;
  onPlayCandidate: (id: string) => void;
  onPlayContext: (context: ContextAudio) => void;
}) {
  const hanzi = item.hanzi?.trim(),
    title = item.title?.trim(),
    pinyin = item.pinyin?.trim(),
    prompt = item.prompt?.trim();
  const heading = hanzi || title || pinyin || prompt;
  const chineseHeading =
    heading && /\p{Script=Han}/u.test(heading) && !/\p{Script=Latin}/u.test(heading);
  const headingLanguage =
    hanzi || chineseHeading ? "zh-Hans" : heading === pinyin ? "zh-Latn" : undefined;

  return (
    <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4">
      {heading && (
        <p
          lang={headingLanguage}
          className={
            hanzi
              ? "hanzi break-words text-2xl font-semibold text-slate-900"
              : "whitespace-pre-wrap break-words text-base font-semibold text-slate-900"
          }
        >
          {heading}
        </p>
      )}
      {candidateClips[item.id] && (
        <button
          type="button"
          className={SECONDARY_BUTTON_CLASS}
          aria-label={
            candidateLabels[item.id] === "approved"
              ? "Nghe bản thu đã kiểm duyệt"
              : candidateLabels[item.id] === "synthetic"
                ? "Nghe giọng tổng hợp — chưa duyệt"
                : "Nghe thử — chưa duyệt"
          }
          onClick={() => onPlayCandidate(item.id)}
        >
          <Volume2 className="inline size-4" />{" "}
          {candidateLabels[item.id] === "approved"
            ? "Nghe bản thu đã kiểm duyệt"
            : candidateLabels[item.id] === "synthetic"
              ? "Giọng tổng hợp"
              : "Nghe thử"}
        </button>
      )}
      {preview && candidateLabels[item.id] === "external" && externalCredits[item.id] && (
        <p className="text-xs text-slate-600">
          {externalCredits[item.id].sourceKind === "pinyin-syllable"
            ? "Mẫu âm tiết Pinyin, không phải bản đọc mục từ: "
            : "Nguồn ngoài giáo trình: "}
          {externalCredits[item.id].author} ·{" "}
          <a
            className="underline"
            href={externalCredits[item.id].sourceUrl}
            target="_blank"
            rel="noreferrer"
          >
            Bản thu gốc
          </a>{" "}
          ·{" "}
          <a
            className="underline"
            href={externalCredits[item.id].licenseUrl}
            target="_blank"
            rel="noreferrer"
          >
            {externalCredits[item.id].license}
          </a>{" "}
          · Chuyển sang WAV mono 16 kHz; chưa nghiệm thu.
        </p>
      )}
      {preview &&
        block.kind === "vocabulary" &&
        contextAudio[item.id] &&
        (!candidateClips[item.id] ||
          externalCredits[item.id]?.sourceKind === "pinyin-syllable") && (
          <ContextAudioCard
            context={contextAudio[item.id]}
            onPlay={() => onPlayContext(contextAudio[item.id])}
          />
        )}{" "}
      {hanzi && title && title !== heading && <p className="font-semibold">{title}</p>}
      {pinyin && pinyin !== heading && (
        <p lang="zh-Latn" className="break-words text-sm text-slate-600">
          {pinyin}
        </p>
      )}
      {prompt && prompt !== heading && prompt !== title && prompt !== pinyin && (
        <p className="whitespace-pre-wrap break-words text-slate-700">{prompt}</p>
      )}
      {(item.hanViet || item.wordType) && (
        <p className="text-xs font-semibold text-sky-800">
          {[item.hanViet, item.wordType].filter(Boolean).join(" · ")}
        </p>
      )}
      {item.meaning && <p>{item.meaning}</p>}
      {item.explanation && <p className="text-sm leading-6">{item.explanation}</p>}
      {item.constraints?.map((c, j) => (
        <p key={j} className="rounded-lg bg-amber-50 p-2 text-sm text-amber-900">
          {c}
        </p>
      ))}
      {item.collocations?.length ? (
        <p className="text-sm text-blue-800">{item.collocations.join(" · ")}</p>
      ) : null}
      {item.examples?.map((ex, j) =>
        ex.segments.length && item.formula?.length ? (
          <GrammarPattern
            key={j}
            title={item.title ?? "Ví dụ"}
            formula={item.formula}
            example={ex.segments}
            pinyin={ex.pinyin}
            meaning={ex.meaning}
          />
        ) : (
          <div key={j} className="rounded-xl bg-slate-50 p-3">
            <p lang="zh-Hans" className="hanzi text-xl font-semibold">
              {ex.hanzi}
            </p>
            <p className="text-sm text-slate-600">{ex.pinyin}</p>
            <p className="text-sm">{ex.meaning}</p>
          </div>
        )
      )}
      {item.rows && (
        <div className="overflow-x-auto" style={{ maxWidth: "100%", overflowX: "auto" }}>
          <table className="min-w-full text-sm">
            <thead>
              <tr>
                {item.columns?.map((c, j) => (
                  <th className="p-2 text-left" key={j}>
                    {c}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {item.rows.map((r, j) => (
                <tr key={j}>
                  {r.map((c, k) => (
                    <td className="border border-slate-200 p-2" key={k}>
                      {c}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {block.kind === "writing" && item.hanzi && Array.from(item.hanzi).length === 1 && (
        <HanziWriterView hanzi={item.hanzi} pinyin={item.pinyin} meaning={item.meaning} />
      )}
    </div>
  );
}
