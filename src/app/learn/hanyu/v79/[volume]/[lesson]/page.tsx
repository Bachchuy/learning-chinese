import {notFound} from "next/navigation";
import {connection} from "next/server";
import {Suspense} from "react";
import {AdaptiveLessonRenderer} from "@/components/curriculum/AdaptiveLessonRenderer";
import {V79ProgressProvider} from "@/components/curriculum/CurriculumProgress";
import {loadV79Lesson} from "@/core/curriculum/v79-lesson-server";

async function Lesson({volume,lesson}:{volume:string;lesson:string}){
 await connection();
 if(!/^[1-6]$/.test(volume)||!/^[1-9][0-9]?$/.test(lesson))notFound();
 const loaded=await loadV79Lesson(Number(volume),Number(lesson));
 if(!loaded)notFound();
 return <V79ProgressProvider><AdaptiveLessonRenderer lesson={loaded.lesson} audio={loaded.audio} approvedCorrectionIds={loaded.approvedCorrectionIds}/></V79ProgressProvider>;
}

export default function Page({params}:{params:Promise<{volume:string;lesson:string}>}){
 return <Suspense fallback={<p className="p-6">Đang mở bài học…</p>}><Content params={params}/></Suspense>;
}
async function Content({params}:{params:Promise<{volume:string;lesson:string}>}){
 const {volume,lesson}=await params;
 return <Lesson volume={volume} lesson={lesson}/>;
}
