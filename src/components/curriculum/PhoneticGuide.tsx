import { phoneticTarget, spokenPinyin, type Syllable } from "@/core/curriculum/phonetic-analysis";

// Teaching illustrations only; no acoustic target, timing, score or fixed neutral-tone curve.
export function ToneContour({
  entry,
  next,
  compact = false,
}: {
  entry: Syllable;
  next?: Syllable;
  compact?: boolean;
}) {
  const low = entry.surface === 3 && !!next && next.surface === 2;
  const shape =
    entry.surface === 1
      ? { d: "M12 12H88", label: "Cao và ngang" }
      : entry.surface === 2
        ? { d: "M12 43Q45 43 88 12", label: "Đi lên" }
        : entry.surface === 4
          ? { d: "M12 12L88 48", label: "Đi xuống" }
          : entry.surface === 3
            ? low
              ? { d: "M12 29Q38 47 88 47", label: "Thường thấp trong cụm" }
              : { d: "M12 26Q42 61 88 24", label: "Có thể hạ rồi nâng" }
            : null;
  return (
    <div className="space-y-1">
      <svg
        viewBox="0 0 100 60"
        role="img"
        aria-label={shape ? "Minh họa: " + shape.label : "Thanh nhẹ, không có đường cố định"}
        className={"w-full rounded-lg bg-blue-50 " + (compact ? "h-9" : "h-10 sm:h-14")}
      >
        <path d="M8 12H92 M8 30H92 M8 48H92" stroke="var(--border)" strokeDasharray="3 3" />
        {shape ? (
          <path
            d={shape.d}
            stroke="var(--primary)"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />
        ) : (
          <text x="50" y="34" textAnchor="middle" fontSize="14" fill="var(--foreground)">
            Linh hoạt
          </text>
        )}
      </svg>
      <p className="text-xs font-medium text-slate-700">
        {shape?.label ?? "Thanh nhẹ · linh hoạt"}
      </p>
    </div>
  );
}
export function PhoneticGuide({ target, compact = false }: { target: string; compact?: boolean }) {
  const entries = phoneticTarget(target);
  if (!entries) return null;
  if (compact)
    return (
      <section aria-label="Thanh điệu mẫu" className="px-4 py-3 sm:px-5">
        <div
          className="grid gap-2"
          style={{ gridTemplateColumns: `repeat(${entries.length},minmax(0,1fr))` }}
        >
          {entries.map((s, i) => (
            <div key={i} className="min-w-0 text-center">
              <p className="text-sm font-semibold text-slate-900">{spokenPinyin(s)}</p>
              <ToneContour compact entry={s} next={entries[i + 1]} />
            </div>
          ))}
        </div>
        <p className="mt-2 text-xs text-slate-600">
          Hướng thanh điệu mẫu, không phải cao độ cố định.
        </p>
        {entries.some((s) => s.lexical !== s.surface) && (
          <p className="mt-1 text-xs text-blue-800">
            {entries
              .filter((s) => s.lexical !== s.surface)
              .map((s) => s.note)
              .join(" ")}
          </p>
        )}
      </section>
    );
  return (
    <section
      aria-labelledby="tone-guide-heading"
      className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4"
    >
      <div>
        <h2 id="tone-guide-heading" className="text-base font-semibold text-slate-900">
          Nhìn thanh điệu trước khi nói
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          Đường nét minh họa xu hướng, không phải cao độ bắt buộc của giọng bạn.
        </p>
      </div>
      <div
        className={
          "grid gap-2 " + (entries.length === 3 ? "grid-cols-3" : "grid-cols-2 sm:grid-cols-4")
        }
      >
        {entries.map((s, i) => (
          <article
            key={i}
            className="min-w-0 space-y-1 rounded-xl border border-slate-200 p-2 sm:space-y-2 sm:p-3"
          >
            <div className="flex flex-col items-start gap-0 sm:flex-row sm:flex-wrap sm:items-baseline sm:gap-x-2">
              <span lang="zh-Hans" className="hanzi text-3xl font-semibold text-blue-900">
                {s.hanzi}
              </span>
              <span className="text-base font-semibold">{s.pinyin}</span>
            </div>
            <p className="min-h-8 text-xs font-medium text-slate-600 sm:min-h-0">
              Thanh {s.lexical}
              {s.lexical !== s.surface ? " → " + s.surface : ""}
              {s.surface === 5 ? " (nhẹ)" : ""}
            </p>
            <ToneContour entry={s} next={entries[i + 1]} />
            <p className="break-words text-xs text-slate-600">
              {s.initial || "Không thanh mẫu"} + {s.final}
            </p>
          </article>
        ))}
      </div>
      <details className="rounded-lg border border-slate-200 px-3">
        <summary className="min-h-11 cursor-pointer py-3 text-sm font-medium text-blue-800">
          Giải thích phát âm và biến điệu
        </summary>
        <div className="space-y-2 pb-3 text-sm text-slate-600">
          {entries.map((s, i) => (
            <p key={i}>
              <b lang="zh-Hans" className="text-slate-900">
                {s.hanzi}
              </b>{" "}
              · {s.pinyin}: {s.note}
            </p>
          ))}
          <p className="text-xs">
            Đây là kiến thức của câu mẫu, không phải kết quả nhận dạng giọng nói.
          </p>
        </div>
      </details>
    </section>
  );
}
