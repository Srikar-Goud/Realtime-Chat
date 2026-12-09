import { Link,useLocation } from "react-router-dom";
import { useAuthStore } from "../store/useAuthStore";
import { useChatStore } from "../store/useChatStore";
import { Search,MoreVertical,Camera } from "lucide-react";
export default function Navbar(){
 const {authUser}=useAuthStore();
 const selected=useChatStore(s=>s.selectedUser);
 const route=useLocation();
 if(authUser && (route.pathname!=="/" || selected)) return null;
 return <header className="bg-base-100/80 backdrop-blur-lg fixed top-0 w-full z-40 border-b border-base-300"><div className="h-16 px-4 flex items-center justify-between max-w-6xl mx-auto">
 <Link to="/" className="flex items-center gap-2"><img src="/talkly-logo.svg" alt="" className="size-10"/><strong className="text-lg">Talkly</strong></Link>
 {authUser && <div className="flex items-center gap-1"><button className="btn btn-ghost btn-circle" aria-label="Open status camera" onClick={()=>window.dispatchEvent(new Event("talkly-camera"))}><Camera size={21}/></button><button className="btn btn-ghost btn-circle" aria-label="Search chats" onClick={()=>window.dispatchEvent(new Event("nexus-search"))}><Search size={21}/></button><details className="dropdown dropdown-end"><summary className="btn btn-ghost btn-circle" aria-label="More options"><MoreVertical size={23}/></summary><ul className="dropdown-content menu bg-base-100 rounded-2xl shadow-xl border border-base-300 w-44 mt-2 z-50"><li><Link to="/profile">Profile</Link></li><li><Link to="/settings">Settings</Link></li><li><Link to="/settings?section=Theme">Theme</Link></li></ul></details></div>}
 </div></header>;
}