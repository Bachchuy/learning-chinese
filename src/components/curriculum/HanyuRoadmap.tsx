"use client";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Check, ChevronRight, Sparkles, Trophy } from "lucide-react";
import catalog from "@/core/curriculum/hanyu-data/catalog.json";
import { summarizeProgress } from "@/core/curriculum/progress-local";
import { useRoadmapRecords } from "./CurriculumProgress";
const ranges = [
  [1, 15],
  [16, 30],
  [1, 10],
  [11, 20],
  [1, 13],
  [14, 26],
] as const;
const colors = [
  "bg-blue-50 text-blue-800",
  "bg-emerald-50 text-emerald-800",
  "bg-violet-50 text-violet-800",
  "bg-amber-50 text-amber-900",
  "bg-rose-50 text-rose-800",
  "bg-cyan-50 text-cyan-900",
];
const lessons = catalog.map((x) => ({
  key: x.lessonKey,
  volume: x.volume,
  lesson: x.lesson,
  titleHanzi: x.titleHanzi,
  titleVi: x.titleVi,
}));
const keys = lessons.map((x) => x.key),
  volumes = ranges.map(([min, max], i) => ({
    volume: i + 1,
    min,
    max,
    items: lessons.filter((x) => x.volume === i + 1),
  }));
const volumeNames = [
  "Nền tảng của bạn",
  "Giao tiếp và ngữ pháp",
  "So sánh và bổ ngữ",
  "Diễn đạt linh hoạt",
  "Đọc hiểu và cách dùng từ",
  "Diễn đạt nâng cao",
];
export function HanyuRoadmap() {
  const records = useRoadmapRecords(keys),
    { completed, active, next } = summarizeProgress(records, keys),
    current = lessons.find((x) => x.key === next) ?? lessons[0],
    count = completed.length,
    percent = Math.round((count / lessons.length) * 100),
    finished = count === lessons.length;
  return (
    <div className="mx-auto max-w-5xl space-y-7 pb-8">
      <Link
        href="/learn"
        className="inline-flex min-h-11 items-center gap-2 text-sm text-slate-600"
      >
        <ArrowLeft className="size-4" /> Giáo trình
      </Link>
      <header>
        <p className="text-xs font-semibold tracking-wider text-blue-700">汉语教程 · 6 QUYỂN</p>
        <h1 className="text-3xl font-bold sm:text-4xl">Hành trình Hán ngữ</h1>
        <p className="text-sm text-slate-600">
          76 bài từ nền tảng đến nâng cao. Tiến độ lưu trên thiết bị; khi đăng nhập dùng không gian
          riêng của tài khoản.
        </p>
      </header>
      <section
        className="space-y-4 rounded-3xl border border-blue-100 bg-gradient-to-br from-blue-50 via-white to-violet-50 p-5 sm:p-7"
        aria-label="Tiến độ học tập"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-2">
            <p className="flex items-center gap-2 text-xs font-semibold text-blue-800">
              <Sparkles className="size-4" />
              {finished ? "HÀNH TRÌNH HOÀN THÀNH" : "TIẾP NỐI HÀNH TRÌNH"}
            </p>
            <h2 className="text-xl font-bold sm:text-2xl">
              {finished
                ? "Đã hoàn thành 76 bài!"
                : active.length
                  ? "Tiếp tục từ nơi đã dừng"
                  : "Bắt đầu hành trình"}
            </h2>
            <p className="text-sm text-slate-600">
              Quyển {current.volume} · Bài {current.lesson} · {current.titleVi}
            </p>
            <Link
              href={`/learn/hanyu/v/${current.volume}/${current.lesson}`}
              className="inline-flex min-h-12 items-center gap-2 rounded-xl bg-blue-700 px-5 text-sm font-semibold text-white"
            >
              {finished ? "Ôn lại" : active.length ? "Học tiếp" : "Bắt đầu học"}
              <ArrowRight className="size-4" />
            </Link>
          </div>
          <div className="flex size-24 flex-col items-center justify-center rounded-full bg-white text-center">
            <Trophy className="size-5 text-amber-600" />
            <span className="text-2xl font-bold text-blue-800">
              {count}
              <span className="text-base text-slate-500">/76</span>
            </span>
            <span className="text-xs text-slate-600">Hoàn thành</span>
          </div>
        </div>
        <div className="flex justify-between text-xs text-slate-600">
          <span>Tiến độ toàn bộ</span>
          <span>{percent}%</span>
        </div>
        <div
          className="h-2 overflow-hidden rounded-full bg-blue-100"
          role="progressbar"
          aria-label="Tiến độ toàn bộ 76 bài"
          aria-valuenow={percent}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <div className="h-full rounded-full bg-blue-700" style={{ width: percent + "%" }} />
        </div>
      </section>
      <section className="space-y-3">
        <h2 className="text-xl font-bold">6 quyển · 76 bài</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {volumes.map((v) => {
            const done = v.items.filter((x) => completed.includes(x.key)).length;
            return (
              <a
                key={v.volume}
                href={`#volume-${v.volume}`}
                className="rounded-2xl border border-slate-200 bg-white p-4"
              >
                <div className="flex items-center gap-3">
                  <span
                    className={`flex size-12 items-center justify-center rounded-xl text-xl font-bold ${colors[v.volume - 1]}`}
                  >
                    {String(v.volume).padStart(2, "0")}
                  </span>
                  <div>
                    <h3 className="font-semibold">{volumeNames[v.volume - 1]}</h3>
                    <p className="text-xs text-slate-600">
                      Quyển {v.volume} · Bài {v.min}–{v.max}
                    </p>
                  </div>
                </div>
                <p className="mt-3 text-xs text-slate-600">
                  {done}/{v.items.length} bài hoàn thành
                </p>
                <span className="mt-2 inline-flex min-h-10 items-center gap-1 text-sm font-semibold text-blue-700">
                  Xem bài <ChevronRight className="size-4" />
                </span>
              </a>
            );
          })}
        </div>
      </section>
      {volumes.map((v) => (
        <section key={v.volume} id={`volume-${v.volume}`} className="scroll-mt-20 space-y-3">
          <div className="flex items-center gap-3">
            <span
              className={`flex size-10 items-center justify-center rounded-xl font-bold ${colors[v.volume - 1]}`}
            >
              {String(v.volume).padStart(2, "0")}
            </span>
            <div>
              <h2 className="text-xl font-bold">Quyển {v.volume}</h2>
              <p className="text-xs text-slate-600">
                {v.items.length} bài · {volumeNames[v.volume - 1]}
              </p>
            </div>
          </div>
          <ol className="space-y-2">
            {v.items.map((item) => {
              const done = completed.includes(item.key),
                started = !!records[item.key],
                isCurrent = item.key === next && !finished;
              return (
                <li key={item.key}>
                  <Link
                    href={`/learn/hanyu/v/${item.volume}/${item.lesson}`}
                    aria-current={isCurrent ? "step" : undefined}
                    className={`group flex min-h-20 items-center gap-3 rounded-2xl border p-3 sm:p-4 focus-visible:outline-2 focus-visible:outline-offset-2 ${isCurrent ? "border-blue-400 bg-blue-50" : done ? "border-emerald-200 bg-emerald-50/60" : "border-slate-200 bg-white hover:border-blue-300"}`}
                  >
                    <span
                      className={`flex size-11 shrink-0 items-center justify-center rounded-xl font-bold tabular-nums ${done ? "bg-emerald-100 text-emerald-800" : isCurrent ? "bg-blue-700 text-white" : "bg-slate-100 text-slate-600"}`}
                    >
                      {done ? (
                        <Check className="size-5" aria-label="Đã hoàn thành" />
                      ) : (
                        String(item.lesson).padStart(2, "0")
                      )}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p lang="zh-Hans" className="hanzi text-lg font-semibold leading-relaxed">
                        {item.titleHanzi}
                      </p>
                      <p className="text-sm font-medium leading-6">{item.titleVi}</p>
                      <p className="mt-0.5 text-xs text-slate-600">
                        {done
                          ? "Đã hoàn thành phiên học"
                          : isCurrent
                            ? "Bước tiếp theo"
                            : started
                              ? "Đang học"
                              : "Chưa học"}
                      </p>
                    </div>
                    <ChevronRight className="size-5 shrink-0 text-blue-700" />
                  </Link>
                </li>
              );
            })}
          </ol>
        </section>
      ))}
    </div>
  );
}
