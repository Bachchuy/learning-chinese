"use client";
import {useState,useRef} from "react";
import Link from "next/link";
import {PronunciationRecorder} from "@/components/curriculum/PronunciationRecorder";
import {AlignmentSessionProvider} from "@/components/curriculum/AlignmentSessionProvider";
import {PhoneticGuide} from "@/components/curriculum/PhoneticGuide";
import {dialogue} from "@/core/curriculum/speaking-studio";
export default function Page(){
 const [index,setIndex]=useState(0),audio=useRef<HTMLAudioElement>(null),line=dialogue[index];
 const src="/api/local-textbook-audio/hanyu/v1/l2?clip="+line.id;
 if(process.env.NODE_ENV!=="development")return <p>Phòng nghiên cứu chưa phát hành.</p>;
 return <div className="mx-auto max-w-3xl space-y-4 pb-8"><Link href="/learn/studio/speaking" className="text-sm text-blue-700">← Speaking Studio</Link><h1 className="text-3xl font-bold text-violet-900">Phân tích từng âm tiết</h1><p className="text-sm text-slate-600">Thử nghiệm local · chưa chấm phát âm</p><div className="grid grid-cols-2 gap-2">{dialogue.map((l,i)=><button key={l.id} aria-pressed={i===index} onClick={()=>{audio.current?.pause();setIndex(i);}} className="min-h-12 rounded-xl bg-violet-50 p-3 text-lg text-violet-900">{l.hanzi}</button>)}</div><div className="rounded-xl bg-violet-50 p-4"><p className="hanzi text-3xl">{line.hanzi}</p><p>{line.pinyin}</p><p>{line.meaning}</p></div><PhoneticGuide target={line.hanzi}/><audio ref={audio} key={src} controls src={src} className="w-full"/><AlignmentSessionProvider><PronunciationRecorder key={line.id} reference={src} target={line.hanzi.replace(/[^\p{Script=Han}]/gu,"")} onBeforeCapture={()=>audio.current?.pause()} onReview={()=>{}}/></AlignmentSessionProvider></div>;
}
