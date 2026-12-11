/* global importScripts, ForcedAligner */
// Only model resources are fetched. Audio is passed by structured clone in memory.
let ready;
function load(){
 if(ready)return ready;
 ready=new Promise((resolve,reject)=>{
  const root="/api/local-alignment/";
  self.Module={locateFile:p=>root+p.split("/").pop(),print:()=>{},printErr:()=>{},onAbort:()=>reject(Error("WASM aborted")),onRuntimeInitialized:()=>resolve(self.Module)};
  try{importScripts(root+"sherpa-onnx-wasm-main-fa.js");self.window=self;importScripts(root+"sherpa-onnx-forced-aligner.js");}catch(e){reject(e);}
 });
 return ready;
}
self.onmessage=async e=>{
 const {samples,rate,target}=e.data||{};
 let aligner,stream;
 try{
  if(!(samples instanceof Float32Array)||!Number.isInteger(rate)||rate<8000||rate>192000||samples.length<rate*.25||samples.length>rate*8||!/^\p{Script=Han}{1,40}$/u.test(target)||!samples.every(Number.isFinite))throw Error("Invalid input");
  const start=performance.now(),mod=await load();
  aligner=new ForcedAligner({modelDir:"zh-aishell3-pinyin",lexicon:"zh-aishell3-pinyin/lexicon.txt"},mod);
  stream=aligner.createStream();stream.acceptWaveform(rate,samples);
  const t=performance.now(),result=aligner.compute(stream,target);
  self.postMessage({ok:true,tiers:result.tiers,duration:samples.length/rate,elapsedMs:performance.now()-t,totalMs:performance.now()-start});
 }catch{self.postMessage({ok:false});}
 finally{stream?.free();aligner?.free();}
};
