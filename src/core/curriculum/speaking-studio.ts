import {lessonTwoReading} from "./lesson-two";
export const dialogue=lessonTwoReading.map(([role,hanzi,pinyin,meaning],index)=>({id:"line-"+index,role,hanzi,pinyin,meaning,index}));
export type Role="A"|"B";
export type SpeakingEvent={id:string;line:string;role:Role;kind:"self-review"|"content-match"|"content-different"|"skipped";hint:boolean;at:number};
export function nextTurn(current:number){return Math.min(Math.max(0,current)+1,dialogue.length);}
export function compareTranscript(value:string,target:string){
 const normalize=(s:string)=>s.normalize("NFKC").replace(/[\s\p{P}]/gu,"");
 const a=normalize(value),b=normalize(target);return a.length&&b.length?(a===b?"match":"different"):"unavailable";
}
export const toneWords=[
 {hanzi:"八",pinyin:"bā",tone:1,clip:"v-ba",meaning:"Tám"},
 {hanzi:"白",pinyin:"bái",tone:2,clip:"v-bai",meaning:"Trắng"},
 {hanzi:"马",pinyin:"mǎ",tone:3,clip:"v-ma",meaning:"Ngựa"},
 {hanzi:"大",pinyin:"dà",tone:4,clip:"v-da",meaning:"Lớn"}
] as const;
export type PitchPoint={time:number;hz:number|null};
export type PitchTrace={points:PitchPoint[];duration:number;median:number|null;voiced:number};
export function estimatePitch(samples:Float32Array,rate:number):PitchTrace{
 if(!Number.isFinite(rate)||rate<8000||!samples.length)return {points:[],duration:0,median:null,voiced:0};
 // Limit processing to 8 seconds. Average before decimation to reduce aliasing.
 const stride=Math.max(1,Math.floor(rate/8000)),sr=rate/stride,n=Math.min(Math.floor(samples.length/stride),Math.floor(sr*8)),x=new Float32Array(n);
 for(let i=0;i<n;i++){let sum=0;for(let k=0;k<stride;k++)sum+=samples[i*stride+k];x[i]=sum/stride;}
 const frame=Math.round(sr*.045),hop=Math.round(sr*.025),minLag=Math.max(2,Math.floor(sr/500)),maxLag=Math.ceil(sr/70),points:PitchPoint[]=[];
 for(let start=0;start+frame<=n;start+=hop){
  let mean=0;for(let j=0;j<frame;j++)mean+=x[start+j];mean/=frame;
  const buf=new Float32Array(frame);let energy=0;for(let j=0;j<frame;j++){buf[j]=x[start+j]-mean;energy+=buf[j]**2;}
  let hz:number|null=null;
  if(Math.sqrt(energy/frame)>=.008){
   const corr=new Float32Array(maxLag+2);
   for(let lag=minLag-1;lag<=maxLag+1;lag++){let ab=0,aa=0,bb=0;for(let j=0;j<frame-lag;j++){const a=buf[j],b=buf[j+lag];ab+=a*b;aa+=a*a;bb+=b*b;}corr[lag]=aa*bb>0?ab/Math.sqrt(aa*bb):0;}
   let peak=0;for(let l=minLag;l<=maxLag;l++)if(corr[l]>=corr[l-1]&&corr[l]>corr[l+1])peak=Math.max(peak,corr[l]);
   if(peak>=.82)for(let l=minLag;l<=maxLag;l++){if(corr[l]>=Math.max(.82,peak*.92)&&corr[l]>=corr[l-1]&&corr[l]>corr[l+1]){hz=sr/l;break;}}
  }
  points.push({time:(start+frame/2)/sr,hz});
 }
 const values=points.flatMap(p=>p.hz===null?[]:[p.hz]).sort((a,b)=>a-b);
 return {points,duration:n/sr,median:values.length>=3?values[Math.floor(values.length/2)]:null,voiced:points.length?values.length/points.length:0};
}
export function relativePitch(trace:PitchTrace){return trace.points.map(p=>({time:p.time,value:p.hz&&trace.median?12*Math.log2(p.hz/trace.median):null}));}
