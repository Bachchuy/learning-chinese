"use client";
import Link from "next/link";

const lessons=[
 {volume:1,lesson:11,label:"V1 · L11",note:"b01-i10 · 不，他们俩不是留学生。"},
 {volume:2,lesson:26,label:"V2 · L26",note:"b02-i13 · 几比几？"},
 {volume:2,lesson:29,label:"V2 · L29",note:"b01-i09, b01-i14 · 干什么？ / 电影光盘吧。"},
 {volume:3,lesson:10,label:"V3 · L10",note:"b01-i09 · 开会呢吗？"},
 {volume:4,lesson:14,label:"V4 · L14",note:"b02-i05 · 倒霉事了。"},
 {volume:4,lesson:19,label:"V4 · L19",note:"b01-i05 · 看见了（chưa highlight từng chữ）"},
 {volume:5,lesson:10,label:"V5 · L10",note:"b01-i05 · 在办公室加班…商业文件。"},
];

export function V79Entry(){
 return <section data-v79-entry="true" className="mx-auto mt-6 max-w-5xl rounded-2xl border border-amber-200 bg-amber-50 p-4">
  <p className="text-xs font-semibold text-amber-900">BẢN HỌC V79 · 8 HIỆU ĐÍNH ĐÃ DUYỆT</p>
  <p className="mt-1 text-sm text-amber-900">Bảy bài dưới đây đã tích hợp 8 hiệu đính V79. Mốc từng chữ vẫn tạm thời; riêng V4·L19 chưa highlight từng chữ.</p>
  <ul className="mt-3 grid gap-2 sm:grid-cols-2">{lessons.map(x=><li key={x.label}><Link className="flex min-h-11 flex-col rounded-xl border border-amber-200 bg-white px-3 py-2 hover:border-amber-400" href={`/learn/hanyu/v79/${x.volume}/${x.lesson}`}><span className="text-sm font-semibold text-slate-900">{x.label}</span><span className="text-xs text-slate-600">{x.note}</span></Link></li>)}</ul>
 </section>;
}
