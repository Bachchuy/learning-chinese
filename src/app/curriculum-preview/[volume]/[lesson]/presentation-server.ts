import {readFile} from "node:fs/promises";
import {createHash} from "node:crypto";
import path from "node:path";
import type {LessonPresentation,ItemPresentation,PreviewImage} from "@/core/curriculum/presentation";
import type {LessonV2} from "@/core/curriculum/lesson-v2";
type Asset={file:string;label:string;width:number;height:number;role:PreviewImage["role"]};
type Meta=Omit<ItemPresentation,"images">&{images?:Asset[]};
type Manifest={lesson:string;item:string;path:string;sha256:string;width:number;height:number};
const readJson=async(root:string,file:string)=>JSON.parse(await readFile(path.resolve(root,file),"utf8"));
export async function loadPresentation(root:string,lesson:LessonV2){
 if(process.env.NODE_ENV!=="development")return {presentation:{},notes:{}};
 let all:Record<string,Record<string,Meta>>;
 try{all=await readJson(root,"v6-presentation.json");}catch(e){if((e as NodeJS.ErrnoException).code==="ENOENT")return {presentation:{},notes:{}};throw e;}
 const manifest=await readJson(root,"cc06-visual-manifest.json") as Manifest[];
 const allNotes=await readJson(root,"v6-block-notes.json") as Record<string,Record<string,string>>;
 const presentation:LessonPresentation={};
 const ids=new Set(lesson.blocks.flatMap(b=>b.items.map(i=>i.id)));
 const raw=all[lesson.lessonKey]??{};
 for(const [id,m] of Object.entries(raw)){
  if(!ids.has(id)||m.target&&!ids.has(m.target))throw Error("Invalid private context link");
  const result:ItemPresentation={role:m.role,category:m.category,target:m.target};
  if(m.images){
   result.images=await Promise.all(m.images.map(async a=>{
    if(!/^p\d{2}-b\d+-i\d+-\d{2}\.png$/.test(a.file))throw Error("Invalid private image name");
    const relative="cc06-visual-assets/"+a.file;
    const entry=manifest.find(x=>x.lesson===lesson.lessonKey&&x.item===id&&x.path===relative);
    if(!entry||entry.width!==a.width||entry.height!==a.height)throw Error("Missing image evidence");
    const data=await readFile(path.resolve(root,relative));
    if(data.length>2_000_000||createHash("sha256").update(data).digest("hex")!==entry.sha256)throw Error("Private image integrity error");
    return {src:"data:image/png;base64,"+data.toString("base64"),width:a.width,height:a.height,label:a.label,role:a.role};
   }));
  }
  presentation[id]=result;
 }
 return {presentation,notes:allNotes[lesson.lessonKey]??{}};
}
