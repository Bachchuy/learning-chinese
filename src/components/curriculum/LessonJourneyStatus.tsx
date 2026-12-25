import { CheckCircle2, Flag } from "lucide-react";
export function LessonJourneyStatus({
  current,
  total,
  label,
  done = false,
}: {
  current: number;
  total: number;
  label: string;
  done?: boolean;
}) {
  const position = done ? total : Math.max(1, Math.min(total, current));
  return (
    <div className="rounded-2xl border border-blue-100 bg-gradient-to-r from-blue-50 via-white to-violet-50 p-3 sm:p-4">
      <div className="flex items-center gap-3">
        <span
          className={`flex size-10 shrink-0 items-center justify-center rounded-xl ${done ? "bg-emerald-100 text-emerald-800" : "bg-blue-100 text-blue-800"}`}
        >
          {done ? <CheckCircle2 className="size-5" /> : <Flag className="size-5" />}
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-xs font-medium text-slate-600">
            {done ? "Mốc thành tựu" : "Vị trí trong bài"}
          </p>
          <p className="text-sm font-semibold leading-6 text-slate-900">
            {done ? "Đã hoàn thành phiên học" : label}
          </p>
        </div>
        <span className="text-sm font-semibold tabular-nums text-blue-800">
          {position}/{total}
        </span>
      </div>
      <div
        className="mt-3 flex gap-1.5"
        aria-label={done ? "Đã hoàn thành" : `Đang ở phần ${position} trên ${total}`}
      >
        {Array.from({ length: total }, (_, i) => (
          <span
            key={i}
            className={`h-1.5 flex-1 rounded-full ${done ? "bg-emerald-600" : i + 1 === position ? "bg-blue-700" : "bg-slate-200"}`}
          />
        ))}
      </div>
    </div>
  );
}
