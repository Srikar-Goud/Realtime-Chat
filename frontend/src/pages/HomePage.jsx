import { useState } from "react";
import { MessageSquare, Users, Phone, Circle, Settings } from "lucide-react";
import { Link } from "react-router-dom";
import { useChatStore } from "../store/useChatStore";
import Sidebar from "../components/Sidebar";
import NoChatSelected from "../components/NoChatSelected";
import ChatContainer from "../components/ChatContainer";
const tabs = [["Chats",MessageSquare],["Status",Circle],["Groups",Users],["Calls",Phone]];
export default function HomePage(){
  const {selectedUser,setSelectedUser} = useChatStore();
  const [tab,setTab] = useState("Chats");
  return <main className="glass-home bg-base-200">
    <div className="glass-shell bg-base-100">
      {tab === "Chats" ? <div className="flex flex-1 min-h-0 overflow-hidden">
        <div className={selectedUser ? "glass-sidebar glass-sidebar-selected" : "glass-sidebar"}><Sidebar /></div>
        {selectedUser ? <ChatContainer /> : <div className="glass-desktop-empty flex-1"><NoChatSelected /></div>}
      </div> : <section className="flex-1 p-6 overflow-auto"><h1 className="text-3xl font-bold">{tab}</h1><p className="mt-4 opacity-70">{tab === "Status" ? "Status sharing is not available yet." : tab === "Groups" ? "Group conversations are not available yet." : "Voice and video calling are not available yet."}</p></section>}
      <nav className="glass-nav" aria-label="Main navigation">{tabs.map(([name,Icon])=><button key={name} type="button" aria-current={tab===name?"page":undefined} onClick={()=>{setSelectedUser(null);setTab(name);}}><Icon size={21}/><span>{name}</span></button>)}<Link to="/settings"><Settings size={21}/><span>Settings</span></Link></nav>
    </div>
  </main>;
}
