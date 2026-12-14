import { create } from "zustand";

export const useThemeStore = create((set) => ({
  reduceMotion: localStorage.getItem("talkly-reduce-motion") === "true",
  setReduceMotion: (value) => { localStorage.setItem("talkly-reduce-motion", String(value)); set({reduceMotion:value}); },
  theme: localStorage.getItem("chat-theme") || "emerald",
  setTheme: (theme) => {
    localStorage.setItem("chat-theme", theme);
    set({ theme });
  },
}));