import { create } from "zustand";
import toast from "react-hot-toast";
import { axiosInstance } from "../lib/axios";
import { useAuthStore } from "./useAuthStore";

const mergeReceipt = (message, receipt) => receipt ? {...message, deliveredAt:message.deliveredAt || receipt.deliveredAt, seenAt:message.seenAt || receipt.seenAt} : message;

export const useChatStore = create((set, get) => ({
  messages: [],
  receiptCache: {},
  requestVersion: 0,
  animatedMessageIds: [],
  users: [],
  usersOwner: null,
  usersRequest: 0,
  usersLoaded: false,
  selectedUser: null,
  isUsersLoading: false,
  isMessagesLoading: false,
  isOlderMessagesLoading: false,
  hasMoreMessages: false,
  nextMessageCursor: null,

  getUsers: async (quiet = false) => {
    const owner=useAuthStore.getState().authUser?._id;
    if(!owner)return;
    const version=get().usersRequest+1;
    const same=get().usersOwner===owner;
    set({usersRequest:version,usersOwner:owner,...(!same?{users:[],usersLoaded:false}:{}),isUsersLoading:!quiet&&(!same||!get().usersLoaded)});
    try {
      const res = await axiosInstance.get("/messages/users?active=1");
      if(useAuthStore.getState().authUser?._id===owner&&get().usersRequest===version)set({ users: res.data,usersLoaded:true });
    } catch (error) {
      toast.error(error.response?.data?.message || "Could not load chats");
    } finally {
      if(get().usersRequest===version)set({ isUsersLoading: false });
    }
  },

  getMessages: async (userId) => {
    const version = get().requestVersion + 1;
    set({isMessagesLoading:true,isOlderMessagesLoading:false,requestVersion:version});
    try {
      const {data} = await axiosInstance.get(`/messages/${userId}`);
      if (get().selectedUser?._id === userId && get().requestVersion === version) {
        set(state => {
          // Keep messages arriving over Socket.IO during the fetch.
          const merged = new Map(data.messages.map(m=>[m._id,m]));
          for(const m of state.messages) if(!merged.has(m._id)) merged.set(m._id,m);
          return {
            messages:[...merged.values()].map(m=>mergeReceipt(m,state.receiptCache[m._id]))
              .sort((a,b)=>new Date(a.createdAt)-new Date(b.createdAt)||a._id.localeCompare(b._id)),
            hasMoreMessages:data.hasMore,
            nextMessageCursor:data.nextCursor,
          };
        });
        const ids = data.messages.filter(m=>m.senderId===userId && !m.deliveredAt).map(m=>m._id);
        if(ids.length) get().acknowledge(ids,false);
      }
    } catch (error) {
      if(get().requestVersion===version) toast.error(error.response?.data?.message || "Could not load messages");
    } finally {
      if (get().requestVersion === version) set({isMessagesLoading:false});
    }
  },

  loadOlderMessages: async (beforePrepend) => {
    const {selectedUser,hasMoreMessages,nextMessageCursor,isOlderMessagesLoading,requestVersion} = get();
    if(!selectedUser||!hasMoreMessages||!nextMessageCursor||isOlderMessagesLoading||get().isMessagesLoading) return 0;
    const userId=selectedUser._id;
    set({isOlderMessagesLoading:true});
    try {
      const {data}=await axiosInstance.get(`/messages/${userId}`,{params:{before:nextMessageCursor}});
      if(get().selectedUser?._id!==userId||get().requestVersion!==requestVersion) return 0;
      // Measure the viewport just before the page is committed, not when the network request starts.
      beforePrepend?.();
      let added=0;
      set(state=>{
        const merged=new Map(state.messages.map(m=>[m._id,m]));
        for(const m of data.messages){
          if(!merged.has(m._id)) added++;
          merged.set(m._id,mergeReceipt(m,state.receiptCache[m._id]));
        }
        return {
          messages:[...merged.values()].sort((a,b)=>new Date(a.createdAt)-new Date(b.createdAt)||a._id.localeCompare(b._id)),
          hasMoreMessages:data.hasMore,
          nextMessageCursor:data.nextCursor,
        };
      });
      return added;
    } catch(error){
      if(get().selectedUser?._id===userId) toast.error(error.response?.data?.message||"Could not load older messages");
      return 0;
    } finally {
      if(get().selectedUser?._id===userId&&get().requestVersion===requestVersion) set({isOlderMessagesLoading:false});
    }
  },
  sendMessage: async (messageData) => {
    const { selectedUser } = get();
    if (!selectedUser) throw new Error("No conversation selected");
    try {
      const res = await axiosInstance.post(`/messages/send/${selectedUser._id}`, messageData);
      if (get().selectedUser?._id === selectedUser._id) {
        set((state) => ({ messages: state.messages.some((m) => m._id === res.data._id) ? state.messages : [...state.messages, mergeReceipt(res.data,state.receiptCache[res.data._id])], animatedMessageIds: [...state.animatedMessageIds, res.data._id].slice(-100) }));
      }
      get().getUsers(true);
      return res.data;
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to send message");
      throw error;
    }
  },

  acknowledge: async (ids, seen) => {
    for (let i = 0; i < ids.length; i += 100) {
      try {
        const res = await axiosInstance.post("/messages/receipts", {ids:ids.slice(i,i+100), seen});
        const receipts = new Map(res.data.map(r => [r._id,r]));
        set(state => ({messages:state.messages.map(m => receipts.has(m._id) ? mergeReceipt(m,receipts.get(m._id)) : m)}));
        if(seen) window.dispatchEvent(new Event("nexus-unread"));
      } catch (error) { console.error("Receipt failed", error); }
    }
  },
  reactToMessage: async (id,emoji) => {
    try {
      const {data}=await axiosInstance.put("/messages/reaction/"+id,{emoji});
      set(state=>({messages:state.messages.map(m=>m._id===data._id?{...m,reactions:data.reactions}:m)}));
    } catch(error){toast.error(error.response?.data?.message || "Reaction failed");}
  },
  subscribeToMessages: () => {
    const { selectedUser } = get();
    if (!selectedUser) return;

    const socket = useAuthStore.getState().socket;

    if (!socket) return;
    socket.on("messageReaction", data=>set(state=>({messages:state.messages.map(m=>m._id===data._id?{...m,reactions:data.reactions}:m)})));
    socket.on("messageReceipt", receipt => {
      set(state => ({receiptCache:{...state.receiptCache,[receipt._id]:mergeReceipt(state.receiptCache[receipt._id] || {},receipt)},messages:state.messages.map(m => m._id === receipt._id ? mergeReceipt(m,receipt) : m)}));
    });
    const listener = (newMessage) => {
      const isMessageSentFromSelectedUser = newMessage.senderId === selectedUser._id;
      if (!isMessageSentFromSelectedUser || get().selectedUser?._id !== selectedUser._id) return;

      set((state) => state.messages.some((m) => m._id === newMessage._id) ? state : ({
        messages: [...state.messages, newMessage],
        animatedMessageIds: [...state.animatedMessageIds, newMessage._id].slice(-100),
      }));
    };
    set({messageListener:listener});
    socket.on("newMessage", listener);
  },

  unsubscribeFromMessages: () => {
    const socket = useAuthStore.getState().socket;
    socket?.off("messageReceipt");
    socket?.off("messageReaction");
    // Keep the global delivery acknowledgement listener registered by auth.
    if (get().messageListener) socket?.off("newMessage", get().messageListener);
  },

  setSelectedUser: (selectedUser) => set(state=>state.selectedUser?._id===selectedUser?._id ? {selectedUser} : {selectedUser,messages:[],animatedMessageIds:[],receiptCache:{},requestVersion:state.requestVersion+1,isMessagesLoading:!!selectedUser,isOlderMessagesLoading:false,hasMoreMessages:false,nextMessageCursor:null}),
}));