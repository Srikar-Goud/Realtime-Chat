import { useEffect, useState } from "react";
import { useChatStore } from "../store/useChatStore";
import { useAuthStore } from "../store/useAuthStore";
import SidebarSkeleton from "./skeletons/SidebarSkeleton";
import { Users } from "lucide-react";

const Sidebar = () => {
  const { getUsers, users, selectedUser, setSelectedUser, isUsersLoading } = useChatStore();

  const { onlineUsers, socket, authUser } = useAuthStore();
  const [query,setQuery]=useState("");
  const [searchOpen,setSearchOpen]=useState(false);
  useEffect(()=>{const show=()=>setSearchOpen(v=>!v);window.addEventListener("nexus-search",show);return()=>window.removeEventListener("nexus-search",show);},[]);
  const [showOnlineOnly, setShowOnlineOnly] = useState(false);

  useEffect(() => {
    getUsers();
    const refresh = () => getUsers(true);
    socket?.on("newMessage",refresh);
    socket?.on("connect",refresh);
    window.addEventListener("nexus-unread",refresh);
    return ()=>{socket?.off("newMessage",refresh);socket?.off("connect",refresh);window.removeEventListener("nexus-unread",refresh);};
  }, [getUsers,socket,authUser?._id]);

  const filteredUsers = users.filter(user=>(!showOnlineOnly || onlineUsers.includes(user._id)) && user.fullName.toLowerCase().includes(query.toLowerCase()));

  if (isUsersLoading) return <SidebarSkeleton />;

  return (
    <aside className="h-full w-full lg:w-72 border-r border-base-300 flex flex-col transition-all duration-200">
      <div className="border-b border-base-300 w-full p-5">
        <div className="flex items-center gap-2">
          <Users className="size-6" />
          <span className="font-medium block">Chats</span>
        </div>
        {searchOpen && <input autoFocus type="search" className="input input-bordered w-full mt-3 rounded-full" placeholder="Search chats" value={query} onChange={e=>setQuery(e.target.value)}/>}
        <div className="mt-3 block">
          <div className="liquid-tabs" data-online={showOnlineOnly} role="group" aria-label="Contact filter">
            <button type="button" aria-pressed={!showOnlineOnly} onClick={() => setShowOnlineOnly(false)}>All</button>
            <button type="button" aria-pressed={showOnlineOnly} onClick={() => setShowOnlineOnly(true)}>Online</button>
          </div>
        </div>
      </div>

      <div className="overflow-y-auto w-full py-3">
        {filteredUsers.map((user) => (
          <button
            key={user._id}
            onClick={() => setSelectedUser(user)}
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
              <div className="font-medium truncate">{user.fullName}</div>
              <div className="text-sm text-zinc-400">
                {user.bio || (onlineUsers.includes(user._id) ? "Online" : "Offline")}
              </div>
            </div>
            {user.unreadCount > 0 && <span className="nexus-unread">{user.unreadCount >= 3 ? "3+" : user.unreadCount} {user.unreadCount === 1 ? "message" : "messages"}</span>}
          </button>
        ))}

        {filteredUsers.length === 0 && (
          <div className="text-center text-zinc-500 py-4">No online users</div>
        )}
      </div>
    </aside>
  );
};
export default Sidebar;