import { useEffect, useRef, useState } from "react";
import { useChatStore } from "../store/useChatStore";
import { useAuthStore } from "../store/useAuthStore";
import SidebarSkeleton from "./skeletons/SidebarSkeleton";
import { Users, Pin, BellOff, Trash2, Plus, RefreshCw } from "lucide-react";

import { axiosInstance } from "../lib/axios";
import toast from "react-hot-toast";

const Sidebar = () => {
  const { getUsers, users, selectedUser, setSelectedUser, isUsersLoading } = useChatStore();

  const { onlineUsers, socket, authUser } = useAuthStore();
  const [menu,setMenu]=useState(null);
  const [pending,setPending]=useState(false);
  const hold=useRef(null), origin=useRef(null), suppress=useRef(false);
  const cancelHold=()=>{clearTimeout(hold.current);hold.current=null;};
  useEffect(()=>()=>clearTimeout(hold.current),[]);
  const change=async(action,value)=>{
    if(!menu||pending)return;
    if(action==="delete"&&!window.confirm("Delete this chat and clear its history for you only?"))return;
    setPending(true);
    try{
      await axiosInstance.put("/messages/preference/"+menu._id,{action,value});
      if(action==="delete"&&selectedUser?._id===menu._id)setSelectedUser(null);
      await getUsers(true);setMenu(null);
    }catch(e){toast.error(e.response?.data?.message||"Could not update chat");}finally{setPending(false);}
  };
  const [query,setQuery]=useState("");
  const [searchOpen,setSearchOpen]=useState(false);
  useEffect(()=>{const show=()=>setSearchOpen(v=>!v);window.addEventListener("nexus-search",show);return()=>window.removeEventListener("nexus-search",show);},[]);
  const [showOnlineOnly, setShowOnlineOnly] = useState(false);

  useEffect(() => {
    const cached=useChatStore.getState();
    getUsers(cached.usersOwner===authUser?._id&&cached.usersLoaded);
    const refresh = () => getUsers(true);
    socket?.on("newMessage",refresh);
    socket?.on("connect",refresh);
    window.addEventListener("nexus-unread",refresh);
    return ()=>{socket?.off("newMessage",refresh);socket?.off("connect",refresh);window.removeEventListener("nexus-unread",refresh);};
  }, [getUsers,socket,authUser?._id]);

  const filteredUsers = users.filter(user=>(!user.deleted || query.trim()) && (!showOnlineOnly || onlineUsers.includes(user._id)) && user.fullName.toLowerCase().includes(query.toLowerCase())).sort((a,b)=>Number(b.pinned)-Number(a.pinned)||new Date(b.lastMessageAt||0)-new Date(a.lastMessageAt||0)||a.fullName.localeCompare(b.fullName));

  if (isUsersLoading) return <SidebarSkeleton />;

  return (
    <aside className="relative h-full w-full lg:w-72 border-r border-base-300 flex flex-col transition-all duration-200">
      <div className="border-b border-base-300 w-full p-5">
        <div className="flex items-center gap-2">
          <Users className="size-6" />
          <span className="font-medium block flex-1">Chats</span><button type="button" className="btn btn-ghost btn-circle btn-sm" aria-label="Refresh chats" onClick={()=>getUsers(true)}><RefreshCw size={18}/></button>
        </div>
        {searchOpen && <input autoFocus type="search" className="input input-bordered w-full mt-3 rounded-full" placeholder="Search chats" value={query} onChange={e=>setQuery(e.target.value)}/>}
        <div className="mt-3 block">
          <div className="liquid-tabs" data-online={showOnlineOnly} role="group" aria-label="Contact filter">
            <button type="button" aria-pressed={!showOnlineOnly} onClick={() => setShowOnlineOnly(false)}>All</button>
            <button type="button" aria-pressed={showOnlineOnly} onClick={() => setShowOnlineOnly(true)}>Online</button>
          </div>
        </div>
      </div>

      <div className="overflow-y-auto w-full py-3 pb-20">
        {filteredUsers.map((user) => (
          <button
            key={user._id}
            onPointerDown={e=>{cancelHold();suppress.current=false;origin.current=[e.clientX,e.clientY];hold.current=setTimeout(()=>{suppress.current=true;setMenu(user);},450);}}
            onPointerMove={e=>{if(origin.current&&Math.hypot(e.clientX-origin.current[0],e.clientY-origin.current[1])>10)cancelHold();}}
            onPointerUp={cancelHold} onPointerCancel={cancelHold} onPointerLeave={cancelHold}
            onContextMenu={e=>{e.preventDefault();cancelHold();suppress.current=true;setMenu(user);}}
            onKeyDown={e=>{if(e.key==="ContextMenu"||(e.shiftKey&&e.key==="F10")){e.preventDefault();setMenu(user);}}}
            onClick={async()=>{if(suppress.current){suppress.current=false;return;}try{if(user.deleted){await axiosInstance.put("/messages/preference/"+user._id,{action:"restore"});getUsers(true);}setSelectedUser(user);}catch{toast.error("Could not open chat");}}}
            className={`
              w-full p-3 flex items-center gap-3 liquid-contact
              hover:bg-base-300 transition-colors
              ${selectedUser?._id === user._id ? "bg-base-300 ring-1 ring-base-300" : ""}
            `}
          >
            <div className="relative">
              <img src={user.profilePic || "/default-avatar.svg"} alt={user.fullName} className="size-12 object-cover rounded-full"/>
              {onlineUsers.includes(user._id) && (
                <span
                  className="absolute bottom-0 right-0 size-3 bg-green-500 
                  rounded-full ring-2 ring-zinc-900"
                />
              )}
            </div>

            {/* User info - only visible on larger screens */}
            <div className="block text-left min-w-0 flex-1">
              <div className="font-medium truncate">{user.fullName} {user.pinned&&<Pin size={12} className="inline"/>} {user.muted&&<BellOff size={12} className="inline"/>}</div>
              <div className="text-sm text-zinc-400 truncate">
                {user.lastMessage ? (user.lastMessage.text || (user.lastMessage.hasAudio?"🎤 Voice message":"📷 Photo")) : user.bio || (onlineUsers.includes(user._id) ? "Online" : "Offline")}
              </div>
            </div>
            {user.unreadCount > 0 && <span className="nexus-unread">{user.unreadCount >= 3 ? "3+" : user.unreadCount} {user.unreadCount === 1 ? "message" : "messages"}</span>}
          </button>
        ))}

        {filteredUsers.length === 0 && (
          <div className="text-center text-zinc-500 py-4">No online users</div>
        )}
      </div>
      <button className="btn btn-circle talkly-new-group" aria-label="Create group" onClick={()=>window.dispatchEvent(new Event("talkly-create-group"))}><Plus/></button>
      {menu&&<div className="fixed inset-0 z-50 bg-black/50 flex items-end sm:items-center justify-center p-4" onClick={()=>!pending&&setMenu(null)}><div role="dialog" aria-modal="true" aria-label="Chat actions" className="bg-base-100 rounded-3xl w-full max-w-xs p-3 shadow-xl nexus-page-enter" onClick={e=>e.stopPropagation()}><h3 className="font-bold p-3">{menu.fullName}</h3><button disabled={pending} className="glass-setting-row" onClick={()=>change("pin",!menu.pinned)}><Pin size={19}/>{menu.pinned?"Unpin chat":"Pin chat"}</button><button disabled={pending} className="glass-setting-row" onClick={()=>change("mute",!menu.muted)}><BellOff size={19}/>{menu.muted?"Unmute notifications":"Mute notifications"}</button><button disabled={pending} className="glass-setting-row text-error" onClick={()=>change("delete")}><Trash2 size={19}/>Delete chat</button><button disabled={pending} className="btn btn-ghost btn-block" onClick={()=>setMenu(null)}>Cancel</button></div></div>}
    </aside>
  );
};
export default Sidebar;