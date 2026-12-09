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

  subscribeToMessages: () => {
    const { selectedUser } = get();
    if (!selectedUser) return;

    const socket = useAuthStore.getState().socket;

    socket.on("newMessage", (newMessage) => {
      const isMessageSentFromSelectedUser = newMessage.senderId === selectedUser._id;
      if (!isMessageSentFromSelectedUser || get().selectedUser?._id !== selectedUser._id) return;

      set((state) => state.messages.some((m) => m._id === newMessage._id) ? state : ({
        messages: [...state.messages, newMessage],
        animatedMessageIds: [...state.animatedMessageIds, newMessage._id].slice(-100),
      }));
    });
  },

  unsubscribeFromMessages: () => {
    const socket = useAuthStore.getState().socket;
    socket.off("newMessage");
  },

  setSelectedUser: (selectedUser) => set({ selectedUser }),
}));