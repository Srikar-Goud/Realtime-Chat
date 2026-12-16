import { useChatStore } from "../store/useChatStore";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import {useLocation,useNavigate} from "react-router-dom";

import toast from "react-hot-toast";
import { axiosInstance } from "../lib/axios";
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
    loadOlderMessages,
    hasMoreMessages,
    isOlderMessagesLoading,
    isMessagesLoading,
    selectedUser,
    subscribeToMessages,
    unsubscribeFromMessages,
  } = useChatStore();
  const { authUser } = useAuthStore();
  const route=useLocation(),navigate=useNavigate();
  const details=new URLSearchParams(route.search).get("details")==="1";
  const setDetails=open=>{
    const p=new URLSearchParams(route.search);
    if(open){p.set("details","1");navigate({pathname:"/",search:p.toString()},{state:{...route.state,fromChatDetails:true}});}
    else if(route.state?.fromChatDetails)navigate(-1);
    else {p.delete("details");navigate({pathname:"/",search:p.toString()},{replace:true,state:route.state});}
  };
  const [report,setReport]=useState(false);
  const [reason,setReason]=useState("");
  const leaving=false;
  const users=useChatStore(s=>s.users);
  const blocked=users.find(u=>u._id===selectedUser._id)?.blocked ?? selectedUser.blocked;
  const back=()=>{if(route.state?.talklyHome)navigate(-1);else navigate("/",{replace:true});};
  const action=async(kind)=>{try{if(kind==="clear"){if(!window.confirm("Clear this chat for you only?"))return;await axiosInstance.delete("/messages/clear/"+selectedUser._id);useChatStore.setState({messages:[],animatedMessageIds:[],receiptCache:{},requestVersion:useChatStore.getState().requestVersion+1,isMessagesLoading:false,isOlderMessagesLoading:false,hasMoreMessages:false,nextMessageCursor:null});await useChatStore.getState().getUsers(true);toast.success("Chat cleared for you");}else if(kind==="block"){if(!blocked&&!window.confirm("Block this contact?"))return;await axiosInstance.put("/messages/block/"+selectedUser._id,{blocked:!blocked});await useChatStore.getState().getUsers(true);toast.success(blocked?"Contact unblocked":"Contact blocked");}else{await axiosInstance.post("/messages/report/"+selectedUser._id,{reason});setReport(false);setReason("");toast.success("Report submitted");}}catch(e){toast.error(e.response?.data?.message||"Action failed");}};
  const [reactionId,setReactionId]=useState(null);
  const hold=useRef(null);
  const origin=useRef(null);
  const cancelHold=()=>{clearTimeout(hold.current);hold.current=null;};
  useEffect(()=>()=>clearTimeout(hold.current),[]);
  useEffect(()=>{setReactionId(null);clearTimeout(hold.current);},[selectedUser._id]);
  const emojis=["👍","❤️","😂","😮","😢","🙏","🔥"];
  const socket = useAuthStore(state=>state.socket);

  useEffect(() => {
    subscribeToMessages();
    getMessages(selectedUser._id);
    const refresh = () => getMessages(selectedUser._id);
    socket?.on("connect",refresh);

    return () => {socket?.off("connect",refresh);unsubscribeFromMessages();};
  }, [selectedUser._id, getMessages, subscribeToMessages, unsubscribeFromMessages, socket]);

  const scrollRef=useRef(null);
  const prependAnchor=useRef(null);
  const followLatest=useRef(true);
  const scrollConversation=useRef(null);
  const [historyAutoPaused,setHistoryAutoPaused]=useState(false);
  const historyLoadingRef=useRef(false);

  // Initial pages and new messages follow the bottom only if the reader
  // has not scrolled into history. Prepending older messages preserves
  // the exact visible content instead of jumping back to the newest chat.
  useLayoutEffect(()=>{
    const el=scrollRef.current;
    if(!el)return;
    if(scrollConversation.current!==selectedUser._id){
      scrollConversation.current=selectedUser._id;
      prependAnchor.current=null;
      followLatest.current=true;
      historyLoadingRef.current=false;
    }
    if(prependAnchor.current && messages[0]?._id!==prependAnchor.current.firstId){
      const anchor=prependAnchor.current;
      prependAnchor.current=null;
      el.scrollTop=anchor.top+(el.scrollHeight-anchor.height);
    }else if(!prependAnchor.current && followLatest.current){
      el.scrollTop=el.scrollHeight;
    }
  },[messages.length,selectedUser._id,isMessagesLoading]);

  const loadHistory=async(automatic=false)=>{
    const el=scrollRef.current;
    if(!el||prependAnchor.current||historyLoadingRef.current||!hasMoreMessages||isOlderMessagesLoading||isMessagesLoading||details)return;
    if(automatic && historyAutoPaused)return;
    historyLoadingRef.current=true;
    prependAnchor.current={top:el.scrollTop,height:el.scrollHeight,firstId:messages[0]?._id};
    try{
      const count=await loadOlderMessages();
      if(!count){
        prependAnchor.current=null;
        // Avoid retry loops on scroll when a network error or cursor issue occurs.
        if(automatic)setHistoryAutoPaused(true);
      }else if(historyAutoPaused){
        setHistoryAutoPaused(false);
      }
    }finally{
      historyLoadingRef.current=false;
    }
  };

  const onScroll=()=>{
    const el=scrollRef.current;
    if(!el)return;
    followLatest.current=el.scrollHeight-el.scrollTop-el.clientHeight<100;
    // Scroll-driven prefetch: trigger before the oldest visible message
    // reaches the viewport. A failure leaves a manual retry control.
    if(el.scrollTop<=450 && !historyAutoPaused)void loadHistory(true);
  };

  useEffect(()=>{
    setHistoryAutoPaused(false);
    prependAnchor.current=null;
    historyLoadingRef.current=false;
  },[selectedUser._id]);

  useEffect(() => {
    if (isMessagesLoading || details) return;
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
  }, [messages, selectedUser._id, isMessagesLoading, acknowledge, details]);
  const latestOutgoing = messages.findLast(m => m.senderId === authUser._id)?._id;

  if(details) return <section className="flex-1 min-w-0 overflow-y-auto nexus-slide-in bg-base-100 p-4"><button className="btn btn-ghost" onClick={()=>setDetails(false)}>‹ Back to chat</button><div className="flex flex-col items-center gap-2 py-6"><img src={selectedUser.profilePic||"/default-avatar.svg"} className="size-24 rounded-full object-cover" alt=""/><h2 className="text-2xl font-bold">{selectedUser.fullName}</h2><p>{selectedUser.bio||"No bio yet"}</p></div><h3 className="font-semibold mb-3">Shared media</h3><div className="grid grid-cols-3 gap-2">{messages.filter(m=>m.image).map(m=><a key={m._id} href={m.image} target="_blank" rel="noreferrer"><img src={m.image} className="aspect-square object-cover rounded-xl w-full" alt="Shared photo"/></a>)}</div>{!messages.some(m=>m.image||m.audio)&&<p className="opacity-60">No shared media</p>}{messages.filter(m=>m.audio).map(m=><audio key={m._id} controls preload="none" src={m.audio} className="max-w-full my-2"/>)}<div className="glass-setting-group mt-8"><button className="glass-setting-row text-error" onClick={()=>action("clear")}>Clear chat</button><button className="glass-setting-row text-error" onClick={()=>action("block")}>{blocked?"Unblock":"Block"} {selectedUser.fullName}</button><button className="glass-setting-row text-error" onClick={()=>setReport(v=>!v)}>Report</button></div>{report&&<form className="mt-3 space-y-2" onSubmit={e=>{e.preventDefault();action("report");}}><textarea className="textarea textarea-bordered w-full" maxLength={500} required value={reason} onChange={e=>setReason(e.target.value)} placeholder="Why are you reporting this contact?"/><button className="btn btn-error" disabled={!reason.trim()}>Submit report</button></form>}</section>;
  if (isMessagesLoading) {
    return (
      <div className={"flex-1 min-w-0 flex flex-col overflow-hidden "+(leaving?"nexus-slide-out":"nexus-slide-in")}>
        <ChatHeader onProfile={()=>setDetails(true)} onBack={back}/>
        <MessageSkeleton />
        {blocked?<p className="p-4 text-center opacity-70">You blocked this contact. Unblock from contact info to send messages.</p>:<MessageInput key={selectedUser._id} />}
      </div>
    );
  }

  return (
    <div className={"flex-1 min-w-0 flex flex-col overflow-hidden "+(leaving?"nexus-slide-out":"nexus-slide-in")}>
      <ChatHeader onProfile={()=>setDetails(true)} onBack={back}/>

      <div ref={scrollRef} onScroll={onScroll} className="flex-1 overflow-y-auto p-4 space-y-4">
        {hasMoreMessages && <div className="flex justify-center">
          <button type="button" className="btn btn-ghost btn-sm" onClick={()=>loadHistory(false)} disabled={isOlderMessagesLoading} aria-label="Load older messages">
            {isOlderMessagesLoading?"Loading older messages…":historyAutoPaused?"Retry loading older messages":"Load older messages"}
          </button>
        </div>}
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
              {message.audio && <audio controls preload="none" src={message.audio} className="nexus-voice-player"/>}
              {message.text && <p>{message.text}</p>}
            </div>
            <div className="nexus-message-meta nexus-reactions flex flex-wrap items-center gap-1 mt-1">
              {Object.entries(message.reactions || {}).map(([uid,emoji])=><button key={uid} type="button" className="nexus-reaction-chip" title={uid===authUser._id?"Remove your reaction":"Reaction"} onClick={()=>uid===authUser._id?reactToMessage(message._id,""):setReactionId(message._id)}>{emoji}</button>)}
              <button type="button" className="nexus-reaction-chip opacity-60" aria-label="React to message" onClick={()=>setReactionId(reactionId===message._id?null:message._id)}>☺</button>
            </div>
            {reactionId===message._id && <div className="nexus-message-meta nexus-reaction-dock" role="group" aria-label="Choose reaction">{emojis.map(emoji=><button type="button" key={emoji} aria-label={"React "+emoji} onClick={()=>{reactToMessage(message._id,message.reactions?.[authUser._id]===emoji?"":emoji);setReactionId(null);}}>{emoji}</button>)}<button type="button" aria-label="Close reactions" onClick={()=>setReactionId(null)}>×</button></div>}
            {message._id === latestOutgoing && <div className="nexus-message-meta nexus-receipt text-xs opacity-70 mt-1">{message.seenAt ? "Seen" : message.deliveredAt ? "Delivered" : "Sent"}</div>}
          </div>
        ))}
      </div>

      {blocked?<p className="p-4 text-center opacity-70">You blocked this contact. Unblock from contact info to send messages.</p>:<MessageInput key={selectedUser._id} />}
    </div>
  );
};
export default ChatContainer;