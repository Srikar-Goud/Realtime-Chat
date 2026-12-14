import { useState,useEffect,useRef } from "react";
import { Link,useLocation } from "react-router-dom";
import { useAuthStore } from "../store/useAuthStore";
import { useChatStore } from "../store/useChatStore";
import ThemePicker from "./ThemePicker";
import { Search,MoreVertical,Camera } from "lucide-react";
export default function Navbar(){
 const {authUser}=useAuthStore();
 const selected=useChatStore(s=>s.selectedUser);
 const route=useLocation();
 const [homeTab,setHomeTab]=useState("Chats");
 useEffect(()=>{const update=e=>setHomeTab(e.detail);window.addEventListener("talkly-tab",update);return()=>window.removeEventListener("talkly-tab",update);},[]);
 const [open,setOpen]=useState(false);const menu=useRef(null);
 useEffect(()=>{setOpen(false);},[route.pathname,selected]);
 useEffect(()=>{if(!open)return;const close=e=>{if(!menu.current?.contains(e.target))setOpen(false);};const key=e=>{if(e.key==="Escape")setOpen(false);};document.addEventListener("pointerdown",close);document.addEventListener("keydown",key);return()=>{document.removeEventListener("pointerdown",close);document.removeEventListener("keydown",key);};},[open]);
 if(authUser && (route.pathname!=="/" || selected || homeTab!=="Chats")) return null;
 return <header className="bg-base-100 fixed top-0 w-full z-40 border-b border-base-300"><div className="h-16 px-4 flex items-center justify-between max-w-6xl mx-auto">
 <Link to="/" className="flex items-center gap-2"><img src="/talkly-logo.svg" alt="" className="size-10"/><strong className="text-lg">Talkly</strong></Link>
 {authUser && <div className="flex items-center gap-1"><button className="btn btn-ghost btn-circle" aria-label="Open status camera" onClick={()=>window.dispatchEvent(new Event("talkly-camera"))}><Camera size={21}/></button><button className="btn btn-ghost btn-circle" aria-label="Search chats" onClick={()=>window.dispatchEvent(new Event("nexus-search"))}><Search size={21}/></button><ThemePicker/><div className="relative" ref={menu}><button type="button" className="btn btn-ghost btn-circle" aria-label="More options" aria-expanded={open} onClick={()=>setOpen(v=>!v)}><MoreVertical size={23}/></button>{open&&<ul className="talkly-fast-menu menu bg-base-100 rounded-2xl shadow-xl border border-base-300 w-44 z-50" onClick={()=>setOpen(false)}>{authUser.role==="admin"&&<li><Link to="/admin">Admin dashboard</Link></li>}<li><Link to="/profile">Profile</Link></li><li><Link to="/settings">Settings</Link></li><li><Link to="/settings?section=Theme">Theme</Link></li></ul>}</div></div>}
 {!authUser&&<ThemePicker/>}
 </div></header>;
}