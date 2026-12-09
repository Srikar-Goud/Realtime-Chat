import { useChatStore } from "./useChatStore";
import { create } from "zustand";
import { axiosInstance } from "../lib/axios.js";
import toast from "react-hot-toast";
import { io } from "socket.io-client";

const BASE_URL = import.meta.env.MODE === "development" ? "http://localhost:5001" : "/";

export const useAuthStore = create((set, get) => ({
  authUser: null,
  isSigningUp: false,
  isGoogleLoading:false,
  isLoggingIn: false,
  isUpdatingProfile: false,
  isCheckingAuth: true,
  onlineUsers: [],
  socket: null,

  checkAuth: async () => {
    try {
      const res = await axiosInstance.get("/auth/check");

      set({ authUser: res.data });
      get().connectSocket();
    } catch (error) {
      console.log("Error in checkAuth:", error);
      set({ authUser: null });
    } finally {
      set({ isCheckingAuth: false });
    }
  },

  signup: async (data) => {
    set({ isSigningUp: true });
    try {
      const res = await axiosInstance.post("/auth/signup", data);
      set({ authUser: res.data });
      toast.success("Account created successfully");
      get().connectSocket();
    } catch (error) {
      toast.error(error.response?.data?.message || "Request failed");
    } finally {
      set({ isSigningUp: false });
    }
  },

  login: async (data) => {
    set({ isLoggingIn: true });
    try {
      const res = await axiosInstance.post("/auth/login", data);
      set({ authUser: res.data });
      toast.success("Logged in successfully");

      get().connectSocket();
    } catch (error) {
      toast.error(error.response?.data?.message || "Request failed");
    } finally {
      set({ isLoggingIn: false });
    }
  },

  googleSignIn: async (credential,link=false) => {
    if(get().isGoogleLoading||get().isLoggingIn||get().isSigningUp)return;
    set({isGoogleLoading:true});
    try{const {data}=await axiosInstance.post(link?"/auth/google/link":"/auth/google",{credential});set({authUser:data});if(!link)get().connectSocket();toast.success(link?"Google account linked":"Signed in with Google");}catch(e){toast.error(e.response?.data?.message||"Google sign-in failed");}finally{set({isGoogleLoading:false});}
  },
  logout: async () => {
    try {
      await axiosInstance.post("/auth/logout");
      window.google?.accounts?.id?.disableAutoSelect();
      get().disconnectSocket();
      useChatStore.setState(state=>({users:[],usersOwner:null,usersLoaded:false,usersRequest:state.usersRequest+1,selectedUser:null,messages:[],receiptCache:{},animatedMessageIds:[],requestVersion:state.requestVersion+1,isUsersLoading:false,isMessagesLoading:false}));
      set({ authUser: null });
      toast.success("Logged out successfully");
    } catch (error) {
      toast.error(error.response?.data?.message || "Request failed");
    }
  },

  updateProfile: async (data) => {
    set({ isUpdatingProfile: true });
    try {
      const res = await axiosInstance.put("/auth/update-profile", data);
      set({ authUser: res.data });
      toast.success("Profile updated successfully");
    } catch (error) {
      console.log("error in update profile:", error);
      toast.error(error.response?.data?.message || "Request failed");
    } finally {
      set({ isUpdatingProfile: false });
    }
  },

  connectSocket: () => {
    const { authUser } = get();
    if (!authUser || get().socket?.connected) return;

    const socket = io(BASE_URL, {
      withCredentials: true,
    });
    socket.connect();

    set({ socket: socket });

    socket.on("newMessage", (message) => {
      axiosInstance.get("/messages/users").then(({data})=>{if(get().authUser?._id!==authUser._id)return;const sender=data.find(u=>u._id===message.senderId);if(sender&&!sender.muted&&document.visibilityState==="visible"&& !document.querySelector(".glass-conversation"))toast(`${sender.fullName}: New message`,{id:"chat-"+sender._id});}).catch(()=>{});
      axiosInstance.post("/messages/receipts", {ids:[message._id], seen:false}).catch(() => {});
    });
    socket.on("getOnlineUsers", (userIds) => {
      set({ onlineUsers: userIds });
    });
  },
  disconnectSocket: () => {
    get().socket?.disconnect();
    set({socket:null, onlineUsers:[]});
  },
}));