import { notFound } from "next/navigation";
import { findPractice,bookOnePractice } from "@/core/curriculum/book-one-practice";
import { PracticeLesson } from "@/components/curriculum/PracticeLesson";
export function generateStaticParams(){return bookOnePractice.filter(p=>p.lesson!==2).map(p=>({lesson:String(p.lesson)}));}
export default async function Page({params}:{params:Promise<{lesson:string}>}) {
 const {lesson}=await params;const data=findPractice(Number(lesson));
 if(!data||String(data.lesson)!==lesson)notFound();
 return <PracticeLesson key={lesson} lesson={data}/>;
}
