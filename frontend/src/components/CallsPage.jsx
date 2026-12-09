import {useEffect,useState} from "react";
import {Phone,Video,RefreshCw} from "lucide-react";
import {axiosInstance} from "../lib/axios";
import {useAuthStore} from "../store/useAuthStore";
export default function CallsPage(){
 const id=useAuthStore(s=>s.authUser?._id);
 const [rows,setRows]=useState([]),[error,setError]=useState("");
 const load=async()=>{try{const {data}=await axiosInstance.get("/calls");setRows(data);setError("");}catch{setError("Could not load call history");}};
 useEffect(()=>{load();window.addEventListener("talkly-calls-refresh",load);return()=>window.removeEventListener("talkly-calls-refresh",load);},[]);
 return <section className="flex-1 overflow-auto p-4"><div className="flex justify-between items-center"><h1 className="text-3xl font-bold">Calls</h1><button className="btn btn-ghost btn-circle" onClick={load} aria-label="Refresh calls"><RefreshCw/></button></div>{error&&<p role="alert">{error}</p>}{!rows.length&&!error&&<p className="opacity-60 py-5">No calls yet.</p>}{rows.map(c=>{const outgoing=String(c.caller?._id)===id,peer=outgoing?c.callee:c.caller;return <div key={c._id} className="glass-setting-row"><img className="size-11 rounded-full object-cover" src={peer?.profilePic||"/default-avatar.svg"} alt=""/><div className="flex-1 min-w-0"><strong>{peer?.fullName||"Unavailable user"}</strong><p className="text-xs opacity-70">{outgoing?"Outgoing":"Incoming"} · {c.status} · {new Date(c.createdAt).toLocaleString()}</p></div><button className="btn btn-ghost btn-circle" disabled={!peer} aria-label="Call again" onClick={()=>window.dispatchEvent(new CustomEvent("talkly-call",{detail:{peer,kind:c.kind}}))}>{c.kind==="video"?<Video/>:<Phone/>}</button></div>})}</section>;
}