import { Volume2 } from "lucide-react";
import type { LessonItem } from "@/core/curriculum/lesson-v2";
import { promptText } from "@/core/curriculum/exercise-policy";
import { collapseContext, type ItemPresentation } from "@/core/curriculum/presentation";
import { contextParts, type ContextAudio } from "@/core/curriculum/context-audio";
import { SourceImages } from "./SourceImages";
import { SECONDARY_BUTTON_CLASS } from "./types";

export function ContextItem({ i, meta }: { i: LessonItem; meta: ItemPresentation }) {
  const body = (
    <div className="space-y-2 break-words">
      <p
        className="whitespace-pre-wrap text-base leading-7"
        style={{ overflowWrap: "anywhere", whiteSpace: "pre-wrap" }}
        lang="zh-Hans"
      >
        {i.speaker ? i.speaker + ": " : ""}
        {promptText(i)}
      </p>
      {i.pinyin && i.pinyin !== promptText(i) && (
        <p className="text-sm text-slate-600">{i.pinyin}</p>
      )}
      {i.meaning && <p className="text-sm">{i.meaning}</p>}
      {i.rows?.length ? (
        <div className="overflow-x-auto" style={{ maxWidth: "100%", overflowX: "auto" }}>
          <table className="min-w-full text-sm">
            <tbody>
              {i.rows.map((r, j) => (
                <tr key={j}>
                  {r.map((c, k) => (
                    <td key={k} className="border border-slate-200 p-2">
                      {c}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
      {i.options?.length && (
        <p className="whitespace-pre-wrap text-sm leading-6">
          {i.options.map((o) => o.text).join("\n")}
        </p>
      )}
      <SourceImages meta={meta} />
    </div>
  );
  return (
    <aside
      data-item-id={i.id}
      data-presentation-role={meta.role}
      className="min-w-0 rounded-xl border border-slate-200 bg-slate-50 p-3"
    >
      {collapseContext(meta) ? (
        <details>
          <summary className="min-h-11 cursor-pointer text-sm font-semibold text-slate-700">
            Ngữ cảnh gốc (đã ghép vào bài luyện)
          </summary>
          {body}
        </details>
      ) : (
        <>
          <p className="mb-2 text-xs font-semibold text-blue-800">
            {meta.role === "oral"
              ? "Luyện đọc thành tiếng · Không chấm tự động"
              : meta.category === "worked-example"
                ? "Ví dụ mẫu"
                : "Ngữ cảnh bài tập"}
          </p>
          {body}
        </>
      )}
    </aside>
  );
}

export function ContextAudioCard({
  context,
  onPlay,
}: {
  context: ContextAudio;
  onPlay: () => void;
}) {
  const parts = contextParts(context);
  if (!parts) return null;
  return (
    <details className="rounded-xl border border-teal-200 bg-teal-50 p-3" data-context-audio="true">
      <summary className="min-h-11 cursor-pointer text-sm font-semibold text-teal-900">
        {context.partialContext
          ? "Nghe ví dụ trong giáo trình"
          : context.characterContext
            ? "Nghe chữ trong ngữ cảnh"
            : "Nghe từ trong ngữ cảnh"}
      </summary>
      <div className="space-y-2 pt-2">
        <p lang="zh-Hans" className="hanzi text-xl leading-relaxed">
          {parts[0]}
          <mark className="rounded bg-amber-200 px-0.5 font-bold text-slate-900">{parts[1]}</mark>
          {parts[2]}
        </p>
        <p className="text-sm text-slate-700">{context.pinyin}</p>
        {context.meaning && <p className="text-sm text-slate-700">{context.meaning}</p>}
        <button type="button" className={SECONDARY_BUTTON_CLASS} onClick={onPlay}>
          <Volume2 className="inline size-4" /> Nghe cả câu
        </button>
        {context.sourceLabel && (
          <p className="text-xs font-medium text-teal-900">Nguồn: {context.sourceLabel}</p>
        )}
        <p className="text-xs text-teal-900">
          Bản thu giáo trình trong ngữ cảnh — không phải phát âm từ độc lập; chưa nghiệm thu.
        </p>
        {context.partialContext && (
          <p className="text-xs text-slate-700">
            Ví dụ tham chiếu cho cấu trúc hoặc biến thể; không phải bản đọc đầy đủ mục từ.
          </p>
        )}
        {context.characterContext && (
          <p className="text-xs text-slate-700">
            Khớp chữ và Pinyin; nghĩa trong câu có thể khác nghĩa của mục từ đang học.
          </p>
        )}
      </div>
    </details>
  );
}
