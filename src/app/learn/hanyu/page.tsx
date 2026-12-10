import Link from "next/link";
import { ArrowLeft, ArrowRight, BookOpen, ChevronRight, Headphones } from "lucide-react";
import { hanyuVolumeOne, sourceInventory } from "@/core/curriculum/catalog";

export const metadata = { title: "Hán ngữ | nunepaho" };

export default function HanyuPage() {
  const volumes = sourceInventory.series.find(s=>s.id==="hanyu")!.volumes;
  return <div className="space-y-6 pb-6">
    <Link href="/learn" className="inline-flex min-h-11 items-center gap-2 text-sm font-medium text-[#475569] focus-visible:outline-2 focus-visible:outline-offset-2"><ArrowLeft aria-hidden="true" className="size-4"/> Giáo trình</Link>
    <header className="space-y-2">
      <p className="text-xs font-mono font-semibold tracking-wider text-[#0369A1]">汉语教程 · 06 QUYỂN</p>
      <h1 className="text-3xl font-bold tracking-tight">Lộ trình Hán ngữ</h1>
      <p className="text-sm text-[#475569]">Số bài được giữ theo từng quyển của tài liệu nguồn, không quy đổi trực tiếp thành cấp HSK.</p>
    </header>
    <section className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_240px] lg:items-start">
      <div className="min-w-0 space-y-4">
        <div className="rounded-xl border border-[#E2E8F0] bg-white p-5 sm:p-6">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#0369A1]"><BookOpen aria-hidden="true" className="size-4"/> QUYỂN 01 · NHẬP MÔN</div>
          <h2 className="mt-3 text-xl font-bold">Tập 1 – Quyển thượng</h2>
          <p className="mt-1 text-sm text-[#475569]">15 bài có thể mở · Bài 1–2 học theo nguồn, bài 3–15 bản luyện tập</p>
          <div className="mt-5 rounded-lg border-l-4 border-[var(--primary)] bg-[var(--primary-subtle)] p-4">
            <p lang="zh-Hans" className="hanzi text-3xl font-bold text-[var(--primary)]">你好</p>
            <p className="mt-1 text-sm font-medium">Bài 1 · Chào hỏi và làm quen với phát âm</p>
            <p className="mt-2 text-xs leading-5 text-[#475569]">Bản học thử biên soạn riêng, đang chờ kiểm duyệt.</p>
            <Link href="/learn/hanyu/1" className="mt-4 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-lg bg-[var(--primary)] px-4 text-sm font-semibold text-white hover:bg-[var(--primary-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--primary)] sm:w-auto">Học thử bài 1 <ArrowRight aria-hidden="true" className="size-4"/></Link>
          </div>
        </div>
        <div className="overflow-hidden rounded-xl border border-[#E2E8F0] bg-white">
          <h2 className="border-b border-[#E2E8F0] p-4 font-semibold">Mục lục quyển 1</h2>
          <ol className="divide-y divide-[#E2E8F0]">
            {hanyuVolumeOne.lessons.map(lesson=><li key={lesson.key} className="flex min-h-16 items-center gap-3 px-4 py-3">
              <span className="w-8 shrink-0 font-mono text-sm tabular-nums text-[#475569]">{String(lesson.lesson).padStart(2,"0")}</span>
              <div className="min-w-0 flex-1"><p className="text-sm font-medium">{lesson.topic}</p><p className="mt-1 text-xs text-[#475569]">Trang {lesson.printedStart} · {lesson.lesson===1?"Bài học tương tác":lesson.lesson===2?"Đủ 6 trang · 171 đoạn thu local":"Bản luyện tập theo chủ đề"}</p></div>
              {<Link href={`/learn/hanyu/${lesson.lesson}`} aria-label={`Học thử bài ${lesson.lesson}`} className="flex size-11 shrink-0 items-center justify-center rounded-md text-[var(--primary)] hover:bg-[var(--primary-subtle)] focus-visible:outline-2"><ChevronRight aria-hidden="true" className="size-5"/></Link>}
            </li>)}
          </ol>
        </div>
      </div>
      <aside className="rounded-xl border border-[#E2E8F0] bg-white p-4">
        <h2 className="font-semibold">Các quyển</h2>
        <div className="mt-3 divide-y divide-[#E2E8F0]">
          {volumes.map(v=><div key={v.volume} className={`py-3 ${v.volume===1?"text-[var(--primary)]":""}`}><p className="font-medium text-sm">Quyển {v.volume} {v.volume===1?"· Đang xem":""}</p><p className="mt-1 flex items-center gap-1.5 text-xs text-[#475569]"><Headphones aria-hidden="true" className="size-3.5"/>{v.audioCount} MP3 nguồn</p><p className="mt-1 text-xs text-[#475569]">{v.volume===1?"Mục lục đã đối chiếu":"Chưa đối chiếu mục lục"}</p></div>)}
        </div>
      </aside>
    </section>
  </div>;
}
