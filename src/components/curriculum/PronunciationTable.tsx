"use client";
import { Volume2, Square } from "lucide-react";
export type PronunciationRow = readonly [string, string];
const group = (i: string) =>
  ["b", "p", "m", "f"].includes(i)
    ? 0
    : ["d", "t", "n", "l"].includes(i)
      ? 1
      : ["g", "k", "h"].includes(i)
        ? 2
        : 3;
const colors = [
  "bg-blue-50 text-blue-800 border-blue-200",
  "bg-emerald-50 text-emerald-800 border-emerald-200",
  "bg-amber-50 text-amber-900 border-amber-200",
  "bg-slate-50 text-slate-700 border-slate-200",
];
type Props = {
  finals: readonly string[];
  rows: readonly PronunciationRow[];
  playing: string | null;
  onSpeak: (id: string) => void;
  canSpeak: (id: string) => boolean;
  rowPrefix?: string;
  minWidth?: number;
};
export function PronunciationTable({
  finals,
  rows,
  playing,
  onSpeak,
  canSpeak,
  rowPrefix = "combine-",
  minWidth = 720,
}: Props) {
  const count = rows.reduce((n, [, v]) => n + v.split(" ").length, 0);
  function cell(id: string, label: string, style: string, accessible = label) {
    const active = playing === id;
    return (
      <button
        type="button"
        disabled={!canSpeak(id)}
        aria-label={(active ? "Dừng " : "Nghe ") + accessible}
        aria-pressed={active}
        onClick={() => onSpeak(id)}
        className={`flex min-h-12 w-full items-center justify-center gap-1 rounded-lg border px-1 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:opacity-50 motion-safe:transition-transform motion-safe:active:scale-95 ${active ? "border-blue-700 bg-blue-700 text-white shadow-sm" : style + " hover:ring-2 hover:ring-blue-300"}`}
      >
        {label}
        {active ? (
          <Square className="size-3 shrink-0 motion-safe:animate-pulse" aria-hidden="true" />
        ) : (
          <Volume2 className="size-3 shrink-0 opacity-60" aria-hidden="true" />
        )}
      </button>
    );
  }
  return (
    <div className="space-y-3">
      <p className="text-xs leading-5 text-slate-600">
        Hàng là thanh mẫu, cột là vận mẫu. Bấm từng ô để nghe. Ô trống là tổ hợp không có trong bài.
      </p>
      <div className="flex flex-wrap gap-2">
        {["Môi", "Đầu lưỡi", "Gốc lưỡi", "Khác / không thanh mẫu"].map((v, i) => (
          <span key={v} className={`rounded-md border px-2 py-1 text-xs ${colors[i]}`}>
            {v}
          </span>
        ))}
      </div>
      <div
        className="max-w-full overflow-x-auto rounded-lg border border-slate-200"
        tabIndex={0}
        aria-label="Bảng ghép âm có thể cuộn ngang"
      >
        <table
          style={{ minWidth }}
          className="w-full table-fixed border-separate border-spacing-1 text-center"
        >
          <caption className="sr-only">Bảng {count} âm tiết theo thanh mẫu và vận mẫu</caption>
          <thead>
            <tr>
              <th scope="col" className="sticky left-0 z-10 bg-white text-xs text-slate-600">
                声母 / 韵母
              </th>
              {finals.map((f) => (
                <th scope="col" key={f} className="text-sm font-semibold text-violet-800">
                  {f}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map(([initial, values]) => (
              <tr key={initial}>
                <th scope="row" className="sticky left-0 z-10 bg-white">
                  {cell(
                    rowPrefix + (initial === "∅" ? "zero" : initial),
                    initial,
                    "bg-white border-slate-200 text-slate-700",
                    "hàng " + initial
                  )}
                </th>
                {finals.map((f) => {
                  const candidate =
                    initial === "∅"
                      ? ({ i: "yi", u: "wu", ü: "yu" } as Record<string, string>)[f]
                      : initial + f;
                  return (
                    <td key={f}>
                      {candidate && values.split(" ").includes(candidate) ? (
                        cell(
                          "syllable-" + candidate.replace("ü", "v"),
                          candidate,
                          colors[group(initial)]
                        )
                      ) : (
                        <span
                          className="block min-h-12 rounded-md bg-slate-50"
                          aria-label="Không có trong bài"
                        />
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-xs text-slate-500">Vuốt ngang nếu cần. Bấm đầu hàng để nghe cả nhóm.</p>
    </div>
  );
}
