import Link from "next/link";
import { ArrowRight, BookOpen, GraduationCap, Headphones, MessageCircle } from "lucide-react";
import { sourceInventory, hanyuVolumeOne } from "@/core/curriculum/catalog";

export const metadata = { title: "Giáo trình | nunepaho" };

export default function LearnPage() {
  const hanyu = sourceInventory.series.find(s => s.id === "hanyu")!;
  const spoken = sourceInventory.series.find(s => s.id === "spoken")!;
  return (
    <div className="space-y-8 pb-6">
      <header className="space-y-2">
        <p className="text-xs font-mono font-semibold tracking-wider uppercase text-[#0369A1]">学习 · Learning library</p>
        <h1 className="text-3xl font-bold tracking-tight text-[#0F172A]">Giáo trình</h1>
        <p className="max-w-2xl text-sm leading-6 text-[#475569]">Học theo từng bài, luyện phát âm và từ vựng, rồi ôn lại bằng hệ thống thẻ hiện có.</p>
      </header>
      <section className="overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white">
        <div className="grid gap-5 p-5 sm:p-7 md:grid-cols-[1fr_160px]">
          <div className="min-w-0 space-y-4">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#0369A1]"><BookOpen aria-hidden="true" className="size-4"/> LỘ TRÌNH CHÍNH</div>
            <div><h2 className="text-2xl font-bold">Giáo trình Hán ngữ</h2><p className="mt-1 text-sm text-[#475569]">6 quyển · Từ nền tảng đến nâng cao</p></div>
            <p className="max-w-lg text-sm leading-6 text-[#475569]">Bắt đầu với quyển 1: chào hỏi, phát âm, giao tiếp cơ bản. Mục lục 15 bài đã được đối chiếu; cả 15 bài có thể mở, bài 1–2 có nội dung và ngữ âm tương tác, bài 3–15 là bản luyện tập.</p>
            <Link href="/learn/hanyu" className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-lg bg-[var(--primary)] px-5 text-sm font-semibold text-white hover:bg-[var(--primary-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--primary)] sm:w-auto">Xem lộ trình <ArrowRight aria-hidden="true" className="size-4"/></Link>
          </div>
          <div className="hidden flex-col justify-between rounded-lg border-l-4 border-[var(--primary)] bg-[var(--primary-subtle)] p-5 md:flex" aria-hidden="true">
            <span className="text-xs font-mono tracking-widest text-[#0369A1]">VOL. 01</span>
            <span lang="zh-Hans" className="hanzi text-5xl font-bold leading-tight text-[var(--primary)]">汉语<br/>教程</span>
            <span className="text-xs text-[#475569]">HÀN NGỮ</span>
          </div>
        </div>
        <div className="grid grid-cols-3 divide-x divide-[#E2E8F0] border-t border-[#E2E8F0] bg-[#F8FAFC]">
          {[["06","Quyển sách"],[String(hanyuVolumeOne.lessons.length),"Mục lục đã kiểm"],[String(hanyu.volumes.reduce((n,v)=>n+v.audioCount,0)),"MP3 nguồn"]].map(([n,label])=><div key={label} className="p-3 sm:p-5"><p className="font-mono text-xl font-semibold tabular-nums sm:text-2xl">{n}</p><p className="text-xs text-[#475569]">{label}</p></div>)}
        </div>
      </section>
      <Link href="/learn/studio" className="flex items-center gap-4 rounded-2xl border border-violet-200 bg-violet-50 p-5 text-violet-900 focus-visible:outline-2"><GraduationCap className="size-8 shrink-0"/><span className="flex-1"><span className="block text-lg font-bold">Active Learning Studio</span><span className="text-sm">Thực hành Pinyin, viết tay và nói · Bài 2 thử nghiệm</span></span><ArrowRight className="size-5"/></Link>
      <section aria-labelledby="supplements" className="space-y-3">
        <h2 id="supplements" className="text-lg font-semibold">Lộ trình bổ trợ</h2>
        <div className="divide-y divide-[#E2E8F0] rounded-xl border border-[#E2E8F0] bg-white">
          <div className="flex items-start gap-3 p-4 sm:p-5"><MessageCircle aria-hidden="true" className="mt-1 size-6 shrink-0 text-[#0369A1]"/><div className="min-w-0 flex-1"><h3 className="font-semibold">Hán ngữ khẩu ngữ tốc thành</h3><p className="mt-1 text-sm text-[#475569]">{spoken.volumes.length} quyển · Đã lập danh mục, chưa có bài học số.</p><p className="mt-2 text-xs font-medium text-[#475569]">Đang đối chiếu nội dung</p></div></div>
          <div className="flex items-start gap-3 p-4 sm:p-5"><GraduationCap aria-hidden="true" className="mt-1 size-6 shrink-0 text-[#0369A1]"/><div className="min-w-0 flex-1"><h3 className="font-semibold">Giáo trình HSK</h3><p className="mt-1 text-sm text-[#475569]">Chờ tài liệu giáo trình. Bộ ôn tập HSK hiện có vẫn hoạt động độc lập.</p><Link href="/decks" className="mt-1 inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-[var(--primary)] focus-visible:outline-2 focus-visible:outline-offset-2">Xem bộ thẻ HSK <ArrowRight aria-hidden="true" className="size-4"/></Link></div></div>
        </div>
      </section>
      <aside className="flex gap-3 text-sm leading-6 text-[#475569]"><Headphones aria-hidden="true" className="mt-1 size-5 shrink-0"/><p>Âm thanh gốc đang được đối chiếu quyền sử dụng và nội dung. Bài học thử sử dụng bản thu tiếng Quan thoại có giấy phép mở, không cần cài giọng hệ điều hành.</p></aside>
    </div>
  );
}
