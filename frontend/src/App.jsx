import CallOverlay from "./components/CallOverlay";
import Navbar from "./components/Navbar";
import AuthLayout from "./components/AuthLayout";
import "./talkly-motion.css";
import "./talkly-refinement.css";

import SignUpPage from "./pages/SignUpPage";
import LoginPage from "./pages/LoginPage";

import { Routes, Route, Navigate } from "react-router-dom";
import { useAuthStore } from "./store/useAuthStore";
import { useThemeStore } from "./store/useThemeStore";
import { lazy, Suspense, useEffect, useState } from "react";

import { Toaster } from "react-hot-toast";

const loadHome = () => import("./pages/HomePage");
const HomePage = lazy(loadHome);
const ProfilePage = lazy(() => import("./pages/ProfilePage"));
const SettingsPage = lazy(() => import("./pages/SettingsPage"));
const AdminPage = lazy(() => import("./pages/AdminPage"));

function Splash({ ready }) {
  const [finished, setFinished] = useState(false);
  if (finished) return null;
  return (
    <div
      className="launch"
      data-ready={ready}
      role="status"
      onAnimationEnd={(event) => {
        if (event.animationName === "handoff") setFinished(true);
      }}
    >
      <img src="/talkly-logo.svg" width="88" height="88" alt="" />
      <strong>Talkly</strong>
    </div>
  );
}

const App = () => {
  const { authUser, checkAuth, isCheckingAuth } = useAuthStore();
  const { theme, reduceMotion } = useThemeStore();

  useEffect(() => {
    checkAuth();
  }, [checkAuth]);

  useEffect(() => {
    if (authUser) void loadHome().catch(() => {}); // The route can retry on navigation.
  }, [authUser]);

  const checking = isCheckingAuth && !authUser;
  return (
    <div data-theme={theme} data-reduce-motion={reduceMotion} className="talkly-app-root">
      <Suspense fallback={<Splash ready={false} />}>
        <Splash ready={!checking} />
        {!checking && (
          <>
            <Navbar />

            <Routes>
              <Route
                path="/"
                element={authUser ? <HomePage key={authUser._id} /> : <Navigate to="/login" replace />}
              />
              <Route element={<AuthLayout />}>
                <Route path="/signup" element={<SignUpPage />} />
                <Route path="/login" element={<LoginPage />} />
              </Route>
              <Route
                path="/settings"
                element={authUser ? <SettingsPage /> : <Navigate to="/login" replace />}
              />
              <Route
                path="/admin"
                element={authUser?.role === "admin" ? <AdminPage /> : <Navigate to="/" replace />}
              />
              <Route
                path="/profile"
                element={authUser ? <ProfilePage /> : <Navigate to="/login" replace />}
              />
            </Routes>

            {authUser && <CallOverlay key={authUser._id} />}
          </>
        )}
      </Suspense>
      <Toaster />
    </div>
  );
};
export default App;
