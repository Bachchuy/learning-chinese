/* global importScripts, ForcedAligner */
// One model per lab session; one operation at a time. No audio persistence.
let ready,aligner,busy=false;
function load(){
 if(ready)return ready;
 ready=new Promise((resolve,reject)=>{
  const root="/api/local-alignment/";
  self.Module={locateFile:p=>root+p.split("/").pop(),print:()=>{},printErr:()=>{},onAbort:()=>reject(Error("WASM aborted")),onRuntimeInitialized:()=>resolve(self.Module)};
  try{importScripts(root+"sherpa-onnx-wasm-main-fa.js");self.window=self;importScripts(root+"sherpa-onnx-forced-aligner.js");}catch(e){reject(e);}
 }).then(mod=>{aligner=new ForcedAligner({modelDir:"zh-aishell3-pinyin",lexicon:"zh-aishell3-pinyin/lexicon.txt"},mod);return aligner;});
 return ready;
}
self.onmessage=async e=>{
 const {id,kind="align",samples,rate,target}=e.data||{};
 if(busy){self.postMessage({id,ok:false});return;}
 busy=true;let stream;
 try{
  if(kind!=="prepare"&&(!(samples instanceof Float32Array)||!Number.isInteger(rate)||rate<8000||rate>192000||samples.length<rate*.25||samples.length>rate*8||!/^\p{Script=Han}{1,40}$/u.test(target)||!samples.every(Number.isFinite)))throw Error("Invalid input");
  const start=performance.now(),warm=!!aligner;await load();
  if(kind==="prepare"){self.postMessage({id,ok:true,kind:"prepared",warm,totalMs:performance.now()-start});return;}
  stream=aligner.createStream();stream.acceptWaveform(rate,samples);
  const t=performance.now(),result=aligner.compute(stream,target);
  self.postMessage({id,ok:true,tiers:result.tiers,duration:samples.length/rate,elapsedMs:performance.now()-t,totalMs:performance.now()-start,warm});
 }catch{self.postMessage({id,ok:false});}
 finally{stream?.free();busy=false;}
};
