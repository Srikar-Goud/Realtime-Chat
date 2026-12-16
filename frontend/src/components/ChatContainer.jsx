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
    requestVersion,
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
  const previousScrollTop=useRef(0);
  const autoAttempted=useRef(null);
  const firstMessageId=messages[0]?._id;

  // Keep the first previously loaded message at the same viewport position.
  // Unlike scrollHeight deltas, this also handles new messages appended
  // while an older page is being fetched.
  useLayoutEffect(()=>{
    const el=scrollRef.current;
    if(scrollConversation.current!==requestVersion){
      scrollConversation.current=requestVersion;
      prependAnchor.current=null;
      autoAttempted.current=null;
      followLatest.current=true;
      previousScrollTop.current=0;
    }
    if(!el)return;
    const anchor=prependAnchor.current;
    if(anchor && firstMessageId!==anchor.firstId){
      prependAnchor.current=null;
      const node=el.querySelector(`[data-history-id="${anchor.firstId}"]`);
      if(node) el.scrollTop+=node.getBoundingClientRect().top-anchor.top;
    }else if(!anchor && followLatest.current){
      el.scrollTop=el.scrollHeight;
    }
    if(!isOlderMessagesLoading)prependAnchor.current=null;
    previousScrollTop.current=el.scrollTop;
  },[messages.length,firstMessageId,requestVersion,isMessagesLoading,isOlderMessagesLoading,details]);

  const loadHistory=async(auto=false)=>{
    const state=useChatStore.getState();
    if(!scrollRef.current||!state.hasMoreMessages||!state.nextMessageCursor||
       state.isOlderMessagesLoading||state.isMessagesLoading)return;
    const cursor=state.nextMessageCursor;
    const version=state.requestVersion;
    if(auto && autoAttempted.current===cursor)return;
    // One automatic attempt per cursor. A failed request stays manually
    // retryable rather than looping on every scroll event.
    autoAttempted.current=cursor;
    const count=await loadOlderMessages(()=>{
      const el=scrollRef.current;
      const firstId=useChatStore.getState().messages[0]?._id;
      if(!el||!firstId)return;
      const node=el.querySelector(`[data-history-id="${firstId}"]`);
      if(node)prependAnchor.current={firstId,top:node.getBoundingClientRect().top};
    });
    if(!count && useChatStore.getState().requestVersion===version)prependAnchor.current=null;
  };

  const onScroll=()=>{
    const el=scrollRef.current;
    if(!el)return;
    const top=el.scrollTop;
    const movingUp=top<previousScrollTop.current;
    previousScrollTop.current=top;
    followLatest.current=el.scrollHeight-top-el.clientHeight<100;
    // Fetch one older page when approaching the top, without waiting
    // for the user to hit the end of the loaded history.
    if(movingUp && top<=400)void loadHistory(true);
  };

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

      <div ref={scrollRef} onScroll={onScroll} style={{overflowAnchor:"none"}} className="flex-1 overflow-y-auto p-4 space-y-4">
        {hasMoreMessages && <div className="flex justify-center">
          <button type="button" className="btn btn-ghost btn-sm" onClick={()=>loadHistory(false)} disabled={isOlderMessagesLoading} aria-label="Load older messages">
            {isOlderMessagesLoading?"Loading older messages…":"Load older messages"}
          </button>
        </div>}
        {messages.map((message) => (
          <div
            key={message._id}
            data-history-id={message._id}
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