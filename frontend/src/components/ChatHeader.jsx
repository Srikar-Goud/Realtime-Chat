import { ChevronLeft, Phone, Video } from "lucide-react";
import { useAuthStore } from "../store/useAuthStore";
import { useChatStore } from "../store/useChatStore";
export default function ChatHeader({onProfile,onBack}){
 const {selectedUser}=useChatStore();const {onlineUsers}=useAuthStore();
 return <header className="p-2.5 border-b border-base-300 liquid-header flex items-center gap-2 shrink-0">
 <button className="btn btn-ghost btn-circle" aria-label="Back to chats" onClick={onBack}><ChevronLeft/></button>
 <button className="flex items-center gap-3 text-left flex-1 min-w-0" onClick={onProfile}><img className="size-11 rounded-full object-cover" src={selectedUser.profilePic||"/default-avatar.svg"} alt=""/><div className="min-w-0"><h3 className="font-semibold truncate">{selectedUser.fullName}</h3><p className="text-xs opacity-70">{onlineUsers.includes(selectedUser._id)?"Online":"Offline"}</p></div></button>
 <button type="button" className="btn btn-ghost btn-circle btn-sm" aria-label="Voice call" disabled={selectedUser.blocked} onClick={()=>window.dispatchEvent(new CustomEvent("talkly-call",{detail:{peer:selectedUser,kind:"voice"}}))}><Phone size={19}/></button>
 <button type="button" className="btn btn-ghost btn-circle btn-sm" aria-label="Video call" disabled={selectedUser.blocked} onClick={()=>window.dispatchEvent(new CustomEvent("talkly-call",{detail:{peer:selectedUser,kind:"video"}}))}><Video size={21}/></button>
 </header>;
}