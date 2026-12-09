import {useEffect,useState} from "react";
import {Link} from "react-router-dom";
import {axiosInstance} from "../lib/axios";
export default function AdminPage(){
 const [data,setData]=useState(null),[error,setError]=useState("");
 const load=async()=>{setError("");try{const r=await axiosInstance.get("/admin/overview");setData(r.data);}catch(e){setError(e.response?.data?.message||"Could not load dashboard");}};
 useEffect(()=>{load();},[]);
 return <main className="glass-settings"><Link to="/settings" className="btn btn-ghost">‹ Settings</Link><h1 className="text-2xl font-bold my-4">Admin dashboard</h1><button className="btn btn-sm mb-4" onClick={load}>Refresh</button>{error&&<p role="alert">{error}</p>}{!data&&!error&&<p>Loading…</p>}{data&&<><h2 className="font-bold my-3">Accounts</h2>{data.users.map(u=><div key={u._id} className="glass-setting-row"><div className="min-w-0 flex-1"><strong>{u.fullName}</strong><p className="text-xs break-all">{u.email}</p></div><span>{u.role||"user"}</span></div>)}<h2 className="font-bold my-3">Groups</h2>{data.groups.map(g=><div key={g._id} className="glass-setting-row">{g.name} · {g.members.length} members</div>)}<h2 className="font-bold my-3">Reports</h2>{data.reports.map(r=><div key={r._id} className="glass-setting-row flex-col items-start"><p>{r.reason}</p><p className="text-xs break-all">Reported: {r.reportedId}</p></div>)}</>}</main>;
}