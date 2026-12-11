"use client";
import {createContext,useContext,useEffect,useState,useSyncExternalStore,type ReactNode} from "react";
import {AlignmentSession} from "@/core/curriculum/alignment-session";
const Context=createContext<AlignmentSession|null>(null);
export function useAlignmentSession(){return useContext(Context);}
export function AlignmentSessionProvider({children}:{children:ReactNode}){
 const [session]=useState(()=>new AlignmentSession());
 const [error,setError]=useState("");
 const state=useSyncExternalStore(session.subscribe,session.getSnapshot,()=>"idle");
 useEffect(()=>{const release=()=>session.dispose();const visibility=()=>{if(document.hidden)release();};window.addEventListener("pagehide",release);document.addEventListener("visibilitychange",visibility);return()=>{window.removeEventListener("pagehide",release);document.removeEventListener("visibilitychange",visibility);release();};},[session]);
 return <Context.Provider value={session}><div className="space-y-2 rounded-xl border border-violet-200 bg-white p-3"><div className="flex flex-wrap items-center justify-between gap-2"><p role="status" className="text-sm font-medium text-violet-900">{state==="ready"?"Bộ phân tích sẵn sàng":state==="loading"?"Đang nạp mô hình…":state==="working"?"Đang phân tích…":"Chưa nạp bộ phân tích"}</p>{state==="idle"?<button className="min-h-11 rounded-lg bg-violet-100 px-3 text-sm font-semibold text-violet-900" onClick={()=>{setError("");void session.prepare().catch(e=>setError(e.message));}}>Chuẩn bị bộ phân tích</button>:<button className="min-h-11 rounded-lg border border-slate-300 px-3 text-sm" onClick={()=>session.dispose()}>{state==="ready"?"Giải phóng mô hình":"Hủy xử lý"}</button>}</div>{error&&<p role="alert" className="text-sm text-slate-600">{error}</p>}<p className="text-xs text-slate-600">Tùy chọn nạp trước khoảng 51 MB trên máy local. Giữ mô hình trong RAM giữa các lần luyện; tự giải phóng sau 60 giây không sử dụng, khi chuyển tab hoặc rời phòng. Không lưu audio.</p></div>{children}</Context.Provider>;
}
