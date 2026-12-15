import CallOverlay from "./components/CallOverlay";
import AdminPage from "./pages/AdminPage";
import Navbar from "./components/Navbar";
import AuthLayout from "./components/AuthLayout";
import "./talkly-motion.css";
import "./talkly-refinement.css";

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
    <div data-theme={theme} data-reduce-motion={reduceMotion} className="talkly-app-root">
      <Navbar />

      <Routes>
        <Route path="/" element={authUser ? <HomePage key={authUser._id} /> : <Navigate to="/login" replace />} />
        <Route element={!authUser ? <AuthLayout/> : <Navigate to="/" replace/>}>
          <Route path="/signup" element={<SignUpPage/>}/>
          <Route path="/login" element={<LoginPage/>}/>
        </Route>
        <Route path="/settings" element={authUser ? <SettingsPage /> : <Navigate to="/login" replace />} />
        <Route path="/admin" element={authUser?.role==="admin"?<AdminPage/>:<Navigate to="/" replace/>}/>
        <Route path="/profile" element={authUser ? <ProfilePage /> : <Navigate to="/login" replace />} />
      </Routes>

      {authUser&&<CallOverlay key={authUser._id}/>}
      <Toaster />
    </div>
  );
};
export default App;