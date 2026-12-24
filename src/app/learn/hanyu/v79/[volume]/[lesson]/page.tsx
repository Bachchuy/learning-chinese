import {redirect} from "next/navigation";

export default async function LegacyV79Page({params}:{params:Promise<{volume:string;lesson:string}>}){
 const {volume,lesson}=await params;
 redirect(`/learn/hanyu/v/${/^[1-6]$/.test(volume)?volume:1}/${/^\d{1,2}$/.test(lesson)?lesson:1}`);
}
