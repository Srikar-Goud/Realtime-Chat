import { useEffect, useState } from "react";
import { MessageSquare, Users, Phone, Circle } from "lucide-react";

import { useChatStore } from "../store/useChatStore";
import GroupsPage from "../components/GroupsPage";
import StatusPage from "../components/StatusPage";
import { axiosInstance } from "../lib/axios";
import { useAuthStore } from "../store/useAuthStore";
import Sidebar from "../components/Sidebar";
import NoChatSelected from "../components/NoChatSelected";
import ChatContainer from "../components/ChatContainer";
const tabs = [["Chats",MessageSquare],["Status",Circle],["Groups",Users],["Calls",Phone]];
export default function HomePage(){
  const {selectedUser,setSelectedUser} = useChatStore();
  const [tab,setTab] = useState("Chats");
  const [createRequest,setCreateRequest]=useState(false);
  const [cameraRequest,setCameraRequest]=useState(0);
  const [newStatus,setNewStatus]=useState(false);
  const authId=useAuthStore(s=>s.authUser?._id);
  const socket=useAuthStore(s=>s.socket);
  useEffect(()=>{let alive=true;const refresh=async()=>{try{const {data}=await axiosInstance.get("/status");if(alive)setNewStatus(data.some(s=>s.owner?._id!==authId&&!s.viewed));}catch{}};refresh();const timer=setInterval(refresh,15000);window.addEventListener("talkly-status-refresh",refresh);socket?.on("statusChanged",refresh);return()=>{alive=false;clearInterval(timer);window.removeEventListener("talkly-status-refresh",refresh);socket?.off("statusChanged",refresh);};},[authId,socket]);
  useEffect(()=>{const camera=()=>{setSelectedUser(null);setTab("Status");setCameraRequest(v=>v+1);};window.addEventListener("talkly-camera",camera);return()=>window.removeEventListener("talkly-camera",camera);},[setSelectedUser]);
  useEffect(()=>{const search=()=>{if(tab!=="Chats"){setTab("Chats");setTimeout(()=>window.dispatchEvent(new Event("nexus-search")),100);}};window.addEventListener("nexus-search",search);return()=>window.removeEventListener("nexus-search",search);},[tab]);
  useEffect(()=>{const create=()=>{setSelectedUser(null);setTab("Groups");setCreateRequest(true);};window.addEventListener("talkly-create-group",create);return()=>window.removeEventListener("talkly-create-group",create);},[setSelectedUser]);
  return <main className={selectedUser ? "glass-home glass-conversation bg-base-200" : "glass-home bg-base-200"}>
    <div className="glass-shell bg-base-100">
      {tab === "Chats" ? <div key="Chats" className="nexus-page-enter flex flex-1 min-h-0 overflow-hidden">
        <div className={selectedUser ? "glass-sidebar glass-sidebar-selected" : "glass-sidebar"}><Sidebar /></div>
        {selectedUser ? <ChatContainer key={selectedUser._id} /> : <div className="glass-desktop-empty flex-1"><NoChatSelected /></div>}
      </div> : tab === "Status" ? <StatusPage cameraRequest={cameraRequest} onCameraHandled={()=>setCameraRequest(0)} /> : tab === "Groups" ? <GroupsPage createRequest={createRequest} onCreated={()=>setCreateRequest(false)}/> : <section key={tab} className="nexus-page-enter flex-1 p-6 overflow-auto"><h1 className="text-3xl font-bold">{tab}</h1><p className="mt-4 opacity-70">{tab === "Status" ? "Status sharing is not available yet." : tab === "Groups" ? "Group conversations are not available yet." : "Voice and video calling are not available yet."}</p></section>}
      <nav style={{"--tab-index":tabs.findIndex(([name])=>name===tab)}} className="glass-nav nexus-nav" aria-label="Main navigation">{tabs.map(([name,Icon])=><button key={name} type="button" aria-current={tab===name?"page":undefined} onClick={()=>{setSelectedUser(null);setTab(name);}}><span className="relative"><Icon size={21}/>{name==="Status"&&newStatus&&<span className="talkly-status-dot" aria-label="Unviewed status updates"/>}</span><span>{name}</span></button>)}</nav>
    </div>
  </main>;
}
