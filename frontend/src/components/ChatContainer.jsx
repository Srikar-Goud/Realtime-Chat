import { useChatStore } from "../store/useChatStore";
import { useEffect, useRef, useState } from "react";

import ChatHeader from "./ChatHeader";
import MessageInput from "./MessageInput";
import MessageSkeleton from "./skeletons/MessageSkeleton";
import { useAuthStore } from "../store/useAuthStore";
import { formatMessageTime } from "../lib/utils";

const ChatContainer = () => {
  const {
    messages,
    acknowledge,
    reactToMessage,
    animatedMessageIds,
    getMessages,
    isMessagesLoading,
    selectedUser,
    subscribeToMessages,
    unsubscribeFromMessages,
  } = useChatStore();
  const { authUser } = useAuthStore();
  const [reactionId,setReactionId]=useState(null);
  const hold=useRef(null);
  const origin=useRef(null);
  const cancelHold=()=>{clearTimeout(hold.current);hold.current=null;};
  useEffect(()=>()=>clearTimeout(hold.current),[]);
  useEffect(()=>{setReactionId(null);clearTimeout(hold.current);},[selectedUser._id]);
  const emojis=["👍","❤️","😂","😮","😢","🙏","🔥"];
  const messageEndRef = useRef(null);
  const socket = useAuthStore(state=>state.socket);

  useEffect(() => {
    subscribeToMessages();
    getMessages(selectedUser._id);
    const refresh = () => getMessages(selectedUser._id);
    socket?.on("connect",refresh);

    return () => {socket?.off("connect",refresh);unsubscribeFromMessages();};
  }, [selectedUser._id, getMessages, subscribeToMessages, unsubscribeFromMessages, socket]);

  useEffect(() => {
    if (messageEndRef.current && messages) {
      messageEndRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages]);

  useEffect(() => {
    if (isMessagesLoading) return;
    const mark = () => {
      if (document.visibilityState !== "visible" || !document.hasFocus()) return;
      const ids = messages.filter(m => m.senderId === selectedUser._id && !m.seenAt).map(m => m._id);
      if (ids.length) acknowledge(ids, true);
    };
    mark();
    window.addEventListener("focus", mark);
    document.addEventListener("visibilitychange", mark);
    return () => {
      window.removeEventListener("focus", mark);
      document.removeEventListener("visibilitychange", mark);
    };
  }, [messages, selectedUser._id, isMessagesLoading, acknowledge]);
  const latestOutgoing = [...messages].reverse().find(m => m.senderId === authUser._id)?._id;

  if (isMessagesLoading) {
    return (
      <div className="flex-1 flex flex-col overflow-auto">
        <ChatHeader />
        <MessageSkeleton />
        <MessageInput key={selectedUser._id} />
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col overflow-auto">
      <ChatHeader />

      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.map((message) => (
          <div
            key={message._id}
            className={`chat ${message.senderId === authUser._id ? "chat-end" : "chat-start"}`}
          >
            <div className=" chat-image avatar">
              <div className="size-10 rounded-full border">
                <img
                  src={
                    message.senderId === authUser._id
                      ? authUser.profilePic || "/default-avatar.svg"
                      : selectedUser.profilePic || "/default-avatar.svg"
                  }
                  alt="profile pic"
                />
              </div>
            </div>
            <div className="chat-header mb-1">
              <time className="text-xs opacity-50 ml-1">
                {formatMessageTime(message.createdAt)}
              </time>
            </div>
            <div onContextMenu={e=>{e.preventDefault();setReactionId(message._id);}} onPointerDown={e=>{cancelHold();origin.current=[e.clientX,e.clientY];hold.current=setTimeout(()=>setReactionId(message._id),450);}} onPointerMove={e=>{if(origin.current && Math.hypot(e.clientX-origin.current[0],e.clientY-origin.current[1])>10)cancelHold();}} onPointerUp={cancelHold} onPointerCancel={cancelHold} onPointerLeave={cancelHold} className={`chat-bubble flex flex-col liquid-bubble ${animatedMessageIds.includes(message._id) ? (message.senderId === authUser._id ? "liquid-outgoing" : "liquid-incoming") : ""}`}>
              {message.image && (
                <img
                  src={message.image}
                  alt="Attachment"
                  className="sm:max-w-[200px] rounded-md mb-2"
                />
              )}
              {message.text && <p>{message.text}</p>}
            </div>
            <div className="chat-footer flex flex-wrap items-center gap-1 mt-1">
              {Object.entries(message.reactions || {}).map(([uid,emoji])=><button key={uid} type="button" className="nexus-reaction-chip" title={uid===authUser._id?"Remove your reaction":"Reaction"} onClick={()=>uid===authUser._id?reactToMessage(message._id,""):setReactionId(message._id)}>{emoji}</button>)}
              <button type="button" className="nexus-reaction-chip opacity-60" aria-label="React to message" onClick={()=>setReactionId(reactionId===message._id?null:message._id)}>☺</button>
            </div>
            {reactionId===message._id && <div className="chat-footer nexus-reaction-dock" role="group" aria-label="Choose reaction">{emojis.map(emoji=><button type="button" key={emoji} aria-label={"React "+emoji} onClick={()=>{reactToMessage(message._id,message.reactions?.[authUser._id]===emoji?"":emoji);setReactionId(null);}}>{emoji}</button>)}<button type="button" aria-label="Close reactions" onClick={()=>setReactionId(null)}>×</button></div>}
            {message._id === latestOutgoing && <div className="chat-footer text-xs opacity-70 mt-1">{message.seenAt ? "Seen" : message.deliveredAt ? "Delivered" : "Sent"}</div>}
          </div>
        ))}
        <div ref={messageEndRef} aria-hidden="true" />
      </div>

      <MessageInput key={selectedUser._id} />
    </div>
  );
};
export default ChatContainer;