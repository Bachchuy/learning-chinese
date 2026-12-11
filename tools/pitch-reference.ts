// Local-only benchmark helper. No audio is written or uploaded.
import {execFileSync} from "node:child_process";
import {join} from "node:path";
import {estimatePitch} from "../src/core/curriculum/pitch-analysis";
const root=process.argv[2];
if(!root)throw Error("Specify private local audio directory");
const clips=["v-ni","v-hao","v-yi","v-wu","v-ba","v-da","v-bu","v-kou","v-bai","v-nv","v-ma"];
const out=clips.map(clip=>{
 const pcm=execFileSync("ffmpeg",["-v","error","-i",join(root,clip+".mp3"),"-ac","1","-ar","16000","-f","f32le","pipe:1"],{maxBuffer:4_000_000});
 const x=new Float32Array(pcm.length/4);for(let i=0;i<x.length;i++)x[i]=pcm.readFloatLE(i*4);
 return {clip,...estimatePitch(x,16000)};
});
console.log(JSON.stringify(out));
