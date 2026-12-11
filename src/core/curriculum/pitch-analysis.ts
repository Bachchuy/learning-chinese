// YIN-inspired estimator (de Cheveigné & Kawahara, JASA 2002, DOI 10.1121/1.1458024).
// Not Praat, not a validated Mandarin pronunciation scorer. No inferred tone scores.
export type PitchPoint={time:number;hz:number|null;confidence:number};
export type SignalQuality={rmsDb:number;peak:number;clippedFraction:number;duration:number;issues:("short"|"quiet"|"clipped"|"invalid")[]};
export type PitchTrace={points:PitchPoint[];duration:number;median:number|null;voiced:number;quality:SignalQuality};
export function signalQuality(samples:Float32Array,rate:number):SignalQuality{
 const issues:SignalQuality["issues"]=[];let energy=0,peak=0,clipped=0;
 const duration=Number.isFinite(rate)&&rate>0?samples.length/rate:0;
 for(const v of samples){if(!Number.isFinite(v)){if(!issues.includes("invalid"))issues.push("invalid");continue;}energy+=v*v;peak=Math.max(peak,Math.abs(v));if(Math.abs(v)>=.995)clipped++;}
 const rmsDb=20*Math.log10(Math.max(1e-8,Math.sqrt(energy/Math.max(1,samples.length))));
 const clippedFraction=clipped/Math.max(1,samples.length);
 if(duration<.25)issues.push("short");if(rmsDb< -45)issues.push("quiet");if(clippedFraction>=.005)issues.push("clipped");
 if(!Number.isFinite(rate)||rate<8000||rate>192000)issues.push("invalid");
 return {rmsDb,peak,clippedFraction,duration,issues};
}
export function estimatePitch(samples:Float32Array,rate:number):PitchTrace{
 const valid=Number.isFinite(rate)&&rate>=8000&&rate<=192000;
 const raw=valid?samples.subarray(0,Math.floor(rate*8)):new Float32Array();
 const quality=signalQuality(raw,rate),duration=quality.duration;
 const empty={points:[],duration,median:null,voiced:0,quality};
 if(quality.issues.includes("invalid")||!raw.length)return empty;
 // Two-pole low pass before bounded decimation, reducing high-harmonic dominance.
 const stride=Math.max(1,Math.floor(rate/12000)),sr=rate/stride,n=Math.floor(raw.length/stride),x=new Float32Array(n);
 const alpha=1-Math.exp(-2*Math.PI*1100/rate);let a=0,b=0;
 for(let i=0;i<n*stride;i++){a+=alpha*(raw[i]-a);b+=alpha*(a-b);if(i%stride===stride-1)x[Math.floor(i/stride)]=b;}
 const minLag=Math.floor(sr/650),maxLag=Math.ceil(sr/55),window=Math.round(sr*.04),hop=Math.round(sr*.01),span=window+maxLag+2;
 const points:PitchPoint[]=[];
 const diff=new Float64Array(maxLag+2),cmnd=new Float64Array(maxLag+2);
 for(let start=0;start+span<=n;start+=hop){
  let sum=0,energy=0;for(let j=0;j<window;j++){const z=x[start+j];sum+=z;energy+=z*z;}
  const rms=Math.sqrt(Math.max(0,energy/window-(sum/window)**2));
  let hz:number|null=null,confidence=0;
  if(rms>=.004){
   function search(width:number,limit:number,threshold:number,fallback:number){
    diff[0]=0;cmnd[0]=1;let running=0;
    for(let lag=1;lag<=limit+1;lag++){const base=start+Math.floor((span-width-lag)/2);let d=0;for(let j=0;j<width;j++){const delta=x[base+j]-x[base+j+lag];d+=delta*delta;}diff[lag]=d;running+=d;cmnd[lag]=running>1e-16?d*lag/running:1;}
    let best=0;
    for(let lag=Math.max(2,minLag);lag<=limit;lag++){if(cmnd[lag]<threshold){while(lag<limit&&cmnd[lag+1]<cmnd[lag])lag++;best=lag;break;}}
    if(!best){let low=fallback;for(let lag=Math.max(2,minLag);lag<=limit;lag++){if(cmnd[lag]<low&&cmnd[lag]<=cmnd[lag-1]&&cmnd[lag]<cmnd[lag+1]){best=lag;low=cmnd[lag];}}}
    if(best){const l=cmnd[best-1],m=cmnd[best],r=cmnd[best+1],den=l-2*m+r;const offset=den>1e-12?Math.max(-.5,Math.min(.5,.5*(l-r)/den)):0;const candidate=sr/(best+offset);if(candidate>=55&&candidate<=650){hz=candidate;confidence=1-m;}}
   }
   search(window,maxLag,.15,.23);
   // Rapid pitch motion can decorrelate a long frame. A shorter, centered pass
   // is permitted only above 100 Hz and with stricter periodicity.
   if(hz===null)search(Math.round(sr*.024),Math.floor(sr/100),.12,.18);
  }
  // Fixed frame-center timestamps are monotonic even when voicing changes.
  points.push({time:(start+span/2)/sr,hz,confidence});
 }
 // Suppress isolated jumps or voiced points, never bridge unvoiced gaps.
 const copy=points.map(p=>({...p}));
 for(let i=1;i<points.length-1;i++){const a=copy[i-1].hz,b=copy[i].hz,c=copy[i+1].hz;if(b!==null&&a===null&&c===null){points[i].hz=null;points[i].confidence=0;}else if(a&&b&&c&&Math.abs(Math.log2(a/c))<.12&&Math.abs(Math.log2(b/a))>.45&&Math.abs(Math.log2(b/c))>.45){points[i].hz=null;points[i].confidence=0;}}
 const values=points.flatMap(p=>p.hz===null?[]:[p.hz]).sort((a,b)=>a-b);
 return {points,duration,median:values.length>=5?values[Math.floor(values.length/2)]:null,voiced:points.length?values.length/points.length:0,quality};
}
export function relativePitch(trace:PitchTrace){return trace.points.map(p=>({time:p.time,value:p.hz&&trace.median?12*Math.log2(p.hz/trace.median):null}));}
