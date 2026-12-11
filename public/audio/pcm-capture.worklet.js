/* global AudioWorkletProcessor, registerProcessor, sampleRate */
// Fixed memory budget; emits one uncompressed Float32 buffer per take.
class PcmCapture extends AudioWorkletProcessor {
 constructor(options) {
  super();
  const seconds=Math.max(.25,Math.min(8,Number(options.processorOptions?.seconds)||8));
  this.data=new Float32Array(Math.floor(sampleRate*seconds));
  this.used=0;this.done=false;
  this.port.onmessage=e=>{if(e.data==="stop")this.finish();};
 }
 finish(){
  if(this.done)return;
  this.done=true;
  const samples=this.data.slice(0,this.used);
  this.port.postMessage({samples,rate:sampleRate},[samples.buffer]);
 }
 process(inputs,outputs){
  for(const channel of outputs[0]||[])channel.fill(0);
  if(this.done)return false;
  const channel=inputs[0]?.[0];
  if(channel){const count=Math.min(channel.length,this.data.length-this.used);this.data.set(channel.subarray(0,count),this.used);this.used+=count;}
  if(this.used>=this.data.length){this.finish();return false;}
  return true;
 }
}
registerProcessor("nunepaho-pcm-capture",PcmCapture);
