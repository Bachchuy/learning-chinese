import {Suspense} from "react";
import {connection} from "next/server";
import {notFound} from "next/navigation";
import {readFile} from "node:fs/promises";
import path from "node:path";
import {AdaptiveLessonRenderer} from "@/components/curriculum/AdaptiveLessonRenderer";
import {PrivatePreviewProgressProvider} from "@/components/curriculum/CurriculumProgress";
import type {Approval} from "@/core/curriculum/exercise-policy";
import type {LessonV2} from "@/core/curriculum/lesson-v2";
async function Preview({params}:{params:Promise<{volume:string;lesson:string}>}){
 // Private local preview only, explicitly configured; never publish textbook data.
 if(process.env.NODE_ENV!=="development"||!process.env.CURRICULUM_PREVIEW_DIR)notFound();
 await connection();
 const {volume,lesson}=await params;
 if(!/^[1-6]$/.test(volume)||!/^\d{1,2}$/.test(lesson)||Number(lesson)<1||String(Number(lesson))!==lesson)notFound();
 const name="hanyu-v"+volume+"-l"+lesson+".json",expected="hanyu/v"+volume+"/l"+lesson;
 let data:LessonV2;
 try{const record=JSON.parse(await readFile(path.resolve(process.env.CURRICULUM_PREVIEW_DIR,name),"utf8"));data=record.draft;if(data.schemaVersion!==2||data.lessonKey!==expected||!Array.isArray(data.blocks))notFound();}catch{notFound();}
 let approvals:Record<string,Approval>={};
 try {const manifest=JSON.parse(await readFile(path.resolve(process.env.CURRICULUM_PREVIEW_DIR,"grading-approvals.json"),"utf8"));approvals=manifest[expected]??{};}catch{/* absent or malformed manifest: fail closed */}
 return <PrivatePreviewProgressProvider><AdaptiveLessonRenderer lesson={data} preview approvals={approvals}/></PrivatePreviewProgressProvider>;
}

export default function Page(props:{params:Promise<{volume:string;lesson:string}>}){return <Suspense fallback={<p>Đang mở bản nháp…</p>}><Preview {...props}/></Suspense>;}
