import { create } from "zustand";
import toast from "react-hot-toast";
import { axiosInstance } from "../lib/axios";
import { useAuthStore } from "./useAuthStore";

export const useChatStore = create((set, get) => ({
  messages: [],
  animatedMessageIds: [],
  users: [],
  selectedUser: null,
  isUsersLoading: false,
  isMessagesLoading: false,

  getUsers: async () => {
    set({ isUsersLoading: true });
    try {
      const res = await axiosInstance.get("/messages/users");
      set({ users: res.data });
    } catch (error) {
      toast.error(error.response.data.message);
    } finally {
      set({ isUsersLoading: false });
    }
  },

  getMessages: async (userId) => {
    set({ isMessagesLoading: true });
    try {
      const res = await axiosInstance.get(`/messages/${userId}`);
      if (get().selectedUser?._id === userId) set({ messages: res.data, animatedMessageIds: [] });
    } catch (error) {
      toast.error(error.response.data.message);
    } finally {
      set({ isMessagesLoading: false });
    }
  },
  sendMessage: async (messageData) => {
    const { selectedUser } = get();
    if (!selectedUser) throw new Error("No conversation selected");
    try {
      const res = await axiosInstance.post(`/messages/send/${selectedUser._id}`, messageData);
      if (get().selectedUser?._id === selectedUser._id) {
        set((state) => ({ messages: state.messages.some((m) => m._id === res.data._id) ? state.messages : [...state.messages, res.data], animatedMessageIds: [...state.animatedMessageIds, res.data._id].slice(-100) }));
      }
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
        set(state => ({messages:state.messages.map(m => receipts.has(m._id) ? {...m,...receipts.get(m._id)} : m)}));
      } catch (error) { console.error("Receipt failed", error); }
    }
  },
  subscribeToMessages: () => {
    const { selectedUser } = get();
    if (!selectedUser) return;

    const socket = useAuthStore.getState().socket;

    if (!socket) return;
    socket.on("messageReceipt", receipt => {
      set(state => ({messages:state.messages.map(m => m._id === receipt._id ? {...m,...receipt} : m)}));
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
    // Keep the global delivery acknowledgement listener registered by auth.
    if (get().messageListener) socket?.off("newMessage", get().messageListener);
  },

  setSelectedUser: (selectedUser) => set({ selectedUser }),
}));