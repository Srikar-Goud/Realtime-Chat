import { useEffect, useState, useRef, useCallback, useLayoutEffect } from "react";
import {useLocation,useNavigate} from "react-router-dom";
import { MessageSquare, Users, Phone, Circle } from "lucide-react";

import { useChatStore } from "../store/useChatStore";
import CallsPage from "../components/CallsPage";
import ContactsPage from "../components/ContactsPage";
import GroupsPage from "../components/GroupsPage";
import StatusPage from "../components/StatusPage";
import { axiosInstance } from "../lib/axios";
import { useAuthStore } from "../store/useAuthStore";
import Sidebar from "../components/Sidebar";
import NoChatSelected from "../components/NoChatSelected";
import ChatContainer from "../components/ChatContainer";
const tabs = [["Chats",MessageSquare],["Status",Circle],["Groups",Users],["Calls",Phone]];
export default function HomePage(){
  const selectedUser=useChatStore(s=>s.selectedUser),setSelectedUser=useChatStore(s=>s.setSelectedUser);
  const route=useLocation(),navigate=useNavigate();
  const params=new URLSearchParams(route.search);
  const requested=params.get("tab");
  const tab=[...tabs.map(([name])=>name),"Contacts"].includes(requested)?requested:"Chats";
  const routeChat=params.get("chat");
  const syncing=useRef(false);
  const current=useRef({route,tab,routeChat});current.current={route,tab,routeChat};
  const setTab=useCallback(name=>{
    const {tab:old,routeChat:chat}=current.current;
    if(name===old&&!chat)return;
    const p=new URLSearchParams();if(name!=="Chats")p.set("tab",name);
    navigate({pathname:"/",search:p.toString()},{state:{talklyHome:true}});
  },[navigate]);
  useLayoutEffect(()=>{
    const state=useChatStore.getState();
    if(!routeChat||tab!=="Chats"){if(state.selectedUser){syncing.current=true;state.setSelectedUser(null);syncing.current=false;}return;}
    if(state.selectedUser?._id===routeChat)return;
    const peer=state.users.find(u=>u._id===routeChat)||(route.state?.peer?._id===routeChat?route.state.peer:null);
    if(peer){syncing.current=true;state.setSelectedUser(peer);syncing.current=false;}
    else {let alive=true;axiosInstance.get("/messages/contacts").then(({data})=>{if(!alive)return;const found=data.find(u=>u._id===routeChat);if(found){syncing.current=true;useChatStore.getState().setSelectedUser(found);syncing.current=false;}else navigate("/",{replace:true});}).catch(()=>{if(alive)navigate("/",{replace:true});});return()=>{alive=false;};}
  },[routeChat,tab,route.state,navigate]);
  useEffect(()=>useChatStore.subscribe((state,prev)=>{
    if(syncing.current||state.selectedUser?._id===prev.selectedUser?._id)return;
    const {routeChat:chat,tab:old}=current.current;
    if(state.selectedUser){if(chat===state.selectedUser._id&&old==="Chats")return;navigate({pathname:"/",search:new URLSearchParams({chat:state.selectedUser._id}).toString()},{state:{talklyHome:true,peer:state.selectedUser}});}
    else if(chat){if(current.current.route.state?.talklyHome)navigate(-1);else navigate("/",{replace:true});}
  }),[navigate]);
  const touch=useRef(null);
  useEffect(()=>{window.dispatchEvent(new CustomEvent("talkly-tab",{detail:tab}));return()=>window.dispatchEvent(new CustomEvent("talkly-tab",{detail:"Chats"}));},[tab]);
  useEffect(()=>{const open=()=>{setTab("Contacts");};window.addEventListener("talkly-new-chat",open);return()=>window.removeEventListener("talkly-new-chat",open);},[setTab]);
  useEffect(()=>{const back=e=>{if(e.key==="Escape"&&!e.defaultPrevented&&!current.current.route.search.includes("details=")){setTab("Chats");}};window.addEventListener("keydown",back);return()=>window.removeEventListener("keydown",back);},[setTab]);
  const [createRequest,setCreateRequest]=useState(false);
  const [cameraRequest,setCameraRequest]=useState(0);
  const [newStatus,setNewStatus]=useState(false);
  const authId=useAuthStore(s=>s.authUser?._id);
  const socket=useAuthStore(s=>s.socket);
  useEffect(()=>{let alive=true;const refresh=async()=>{try{const {data}=await axiosInstance.get("/status");if(alive)setNewStatus(data.some(s=>s.owner?._id!==authId&&!s.viewed));}catch{}};refresh();const timer=setInterval(()=>{if(document.visibilityState==="visible")refresh();},60000);window.addEventListener("talkly-status-refresh",refresh);socket?.on("statusChanged",refresh);socket?.on("connect",refresh);return()=>{alive=false;clearInterval(timer);window.removeEventListener("talkly-status-refresh",refresh);socket?.off("statusChanged",refresh);socket?.off("connect",refresh);};},[authId,socket]);
  useEffect(()=>{const camera=()=>{setTab("Status");setCameraRequest(v=>v+1);};window.addEventListener("talkly-camera",camera);return()=>window.removeEventListener("talkly-camera",camera);},[setTab]);
  useEffect(()=>{const search=()=>{if(tab!=="Chats"){setTab("Chats");setTimeout(()=>window.dispatchEvent(new Event("nexus-search")),100);}};window.addEventListener("nexus-search",search);return()=>window.removeEventListener("nexus-search",search);},[tab,setTab]);
  useEffect(()=>{const create=()=>{setTab("Groups");setCreateRequest(true);};window.addEventListener("talkly-create-group",create);return()=>window.removeEventListener("talkly-create-group",create);},[setTab]);
  return <main onTouchStart={e=>{touch.current=null;if(selectedUser||tab==="Contacts"||e.touches.length!==1||e.target.closest("input,textarea,[role=dialog],nav"))return;touch.current=[e.touches[0].clientX,e.touches[0].clientY];}} onTouchCancel={()=>{touch.current=null;}} onTouchEnd={e=>{if(!touch.current)return;const [x,y]=touch.current;touch.current=null;const dx=e.changedTouches[0].clientX-x,dy=e.changedTouches[0].clientY-y;if(e.target.closest("[role=dialog]")||Math.abs(dx)<75||Math.abs(dx)<Math.abs(dy)*1.5)return;const i=tabs.findIndex(([n])=>n===tab);const next=tabs[i+(dx<0?1:-1)];if(next)setTab(next[0]);}} className={selectedUser || tab!=="Chats" ? "glass-home glass-conversation bg-base-200" : "glass-home bg-base-200"}>
    <div className="glass-shell bg-base-100">
      {tab!=="Chats"&&<button className="btn btn-ghost btn-sm self-start m-2" onClick={()=>{setTab("Chats");}}>‹ Chats</button>}
      {tab === "Contacts" ? <ContactsPage onSelect={u=>{setSelectedUser(u);}} onGroup={()=>{setTab("Groups");setCreateRequest(true);}}/> : tab === "Chats" ? <div key="Chats" className="nexus-page-enter flex flex-1 min-h-0 overflow-hidden">
        <div className={selectedUser ? "glass-sidebar glass-sidebar-selected" : "glass-sidebar"}><Sidebar /></div>
        {selectedUser ? <ChatContainer key={selectedUser._id} /> : <div className="glass-desktop-empty flex-1"><NoChatSelected /></div>}
      </div> : tab === "Status" ? <StatusPage cameraRequest={cameraRequest} onCameraHandled={()=>setCameraRequest(0)} /> : tab === "Groups" ? <GroupsPage createRequest={createRequest} onCreated={()=>setCreateRequest(false)}/> : <CallsPage/>}
      <nav style={{"--tab-index":tabs.findIndex(([name])=>name===tab)}} className={"glass-nav nexus-nav "+(!selectedUser&&tab!=="Contacts"?"talkly-show-nav":"")} aria-label="Main navigation">{tabs.map(([name,Icon])=><button key={name} type="button" aria-current={tab===name?"page":undefined} onClick={()=>{setTab(name);}}><span className="relative"><Icon size={21}/>{name==="Status"&&newStatus&&<span className="talkly-status-dot" aria-label="Unviewed status updates"/>}</span><span>{name}</span></button>)}</nav>
    </div>
  </main>;
}
