export type SessionState="idle"|"loading"|"ready"|"working";
export class AlignmentSession {
 private worker:Worker|null=null;
 private pending:{id:number;resolve:(v:unknown)=>void;reject:(e:Error)=>void}|null=null;
 private timeout:ReturnType<typeof setTimeout>|null=null;
 private idleTimer:ReturnType<typeof setTimeout>|null=null;
 private serial=0;
 private state:SessionState="idle";
 private listeners=new Set<()=>void>();
 constructor(private factory=()=>new Worker("/audio/local-alignment.worker.js"),private idleMs=60000){}
 getSnapshot=()=>this.state;
 subscribe=(fn:()=>void)=>{this.listeners.add(fn);return()=>{this.listeners.delete(fn);};};
 private update(s:SessionState){this.state=s;for(const fn of this.listeners)fn();}
 private clearTimers(){if(this.timeout)clearTimeout(this.timeout);if(this.idleTimer)clearTimeout(this.idleTimer);this.timeout=null;this.idleTimer=null;}
 dispose=()=>{this.clearTimers();this.worker?.terminate();this.worker=null;const p=this.pending;this.pending=null;p?.reject(Error("Đã hủy phân tích."));this.update("idle");};
 private request(kind:"prepare"|"align",input?:{samples:Float32Array;rate:number;target:string}):Promise<unknown>{
  if(this.pending)return Promise.reject(Error("Đang xử lý một yêu cầu."));
  this.clearTimers();const warm=this.state==="ready";
  try{if(!this.worker)this.worker=this.factory();}catch{return Promise.reject(Error("Trình duyệt không mở được Web Worker."));}
  const w=this.worker,id=++this.serial;this.update(warm?"working":"loading");
  return new Promise((resolve,reject)=>{
   this.pending={id,resolve,reject};
   const fail=(message:string)=>{if(this.worker!==w||this.pending?.id!==id)return;const p=this.pending;this.pending=null;this.dispose();p.reject(Error(message));};
   w.onmessage=e=>{if(this.worker!==w||this.pending?.id!==id||e.data?.id!==id)return;if(!e.data.ok){fail("Không tạo được căn chỉnh hợp lệ.");return;}this.pending=null;this.clearTimers();this.update("ready");this.idleTimer=setTimeout(this.dispose,this.idleMs);resolve(e.data);};
   w.onerror=()=>fail("Không mở được WASM hoặc mô hình local.");
   this.timeout=setTimeout(()=>fail("Quá thời gian nạp hoặc suy luận mô hình."),90000);
   try{if(input){const samples=input.samples.slice();w.postMessage({id,kind,...input,samples},[samples.buffer]);}else w.postMessage({id,kind});}catch{fail("Không gửi được dữ liệu vào bộ xử lý.");}
  });
 }
 prepare=()=>this.state==="ready"?Promise.resolve(undefined):this.request("prepare");
 align=(samples:Float32Array,rate:number,target:string)=>this.request("align",{samples,rate,target});
}
