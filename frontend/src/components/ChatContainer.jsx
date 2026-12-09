import { useChatStore } from "../store/useChatStore";
import { useEffect, useRef } from "react";

import ChatHeader from "./ChatHeader";
import MessageInput from "./MessageInput";
import MessageSkeleton from "./skeletons/MessageSkeleton";
import { useAuthStore } from "../store/useAuthStore";
import { formatMessageTime } from "../lib/utils";

const ChatContainer = () => {
  const {
    messages,
    acknowledge,
    animatedMessageIds,
    getMessages,
    isMessagesLoading,
    selectedUser,
    subscribeToMessages,
    unsubscribeFromMessages,
  } = useChatStore();
  const { authUser } = useAuthStore();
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
                      ? authUser.profilePic || "/avatar.png"
                      : selectedUser.profilePic || "/avatar.png"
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
            <div className={`chat-bubble flex flex-col liquid-bubble ${animatedMessageIds.includes(message._id) ? (message.senderId === authUser._id ? "liquid-outgoing" : "liquid-incoming") : ""}`}>
              {message.image && (
                <img
                  src={message.image}
                  alt="Attachment"
                  className="sm:max-w-[200px] rounded-md mb-2"
                />
              )}
              {message.text && <p>{message.text}</p>}
            </div>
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