import CallOverlay from "./components/CallOverlay";
import AdminPage from "./pages/AdminPage";
import Navbar from "./components/Navbar";

import HomePage from "./pages/HomePage";
import SignUpPage from "./pages/SignUpPage";
import LoginPage from "./pages/LoginPage";
import SettingsPage from "./pages/SettingsPage";
import ProfilePage from "./pages/ProfilePage";

import { Routes, Route, Navigate } from "react-router-dom";
import { useAuthStore } from "./store/useAuthStore";
import { useThemeStore } from "./store/useThemeStore";
import { useEffect } from "react";


import { Toaster } from "react-hot-toast";

const App = () => {
  const { authUser, checkAuth, isCheckingAuth } = useAuthStore();
  const { theme, reduceMotion } = useThemeStore();



  useEffect(() => {
    checkAuth();
  }, [checkAuth]);



  if (isCheckingAuth && !authUser)
    return (
      <div data-theme={theme} data-reduce-motion={reduceMotion} className="nexus-splash bg-base-100"><img src="/talkly-logo.svg" alt="Talkly" /><h1>Talkly</h1><span role="status" className="sr-only">Loading Talkly</span>
      </div>
    );

  return (
    <div data-theme={theme} data-reduce-motion={reduceMotion}>
      <Navbar />

      <Routes>
        <Route path="/" element={authUser ? <HomePage key={authUser._id} /> : <Navigate to="/login" />} />
        <Route path="/signup" element={!authUser ? <SignUpPage /> : <Navigate to="/" />} />
        <Route path="/login" element={!authUser ? <LoginPage /> : <Navigate to="/" />} />
        <Route path="/settings" element={authUser ? <SettingsPage /> : <Navigate to="/login" />} />
        <Route path="/admin" element={authUser?.role==="admin"?<AdminPage/>:<Navigate to="/" replace/>}/>
        <Route path="/profile" element={authUser ? <ProfilePage /> : <Navigate to="/login" />} />
      </Routes>

      {authUser&&<CallOverlay key={authUser._id}/>}
      <Toaster />
    </div>
  );
};
export default App;