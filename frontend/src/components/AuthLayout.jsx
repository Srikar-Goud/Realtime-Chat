import { useEffect, useState } from "react";
import { NavLink, Navigate, Outlet, useLocation } from "react-router-dom";
import { useThemeStore } from "../store/useThemeStore";
import { useAuthStore } from "../store/useAuthStore";
import AppearanceToggle from "./AppearanceToggle";
import ConversationArt from "./ConversationArt";
import GoogleSignIn from "./GoogleSignIn";
import "../auth.css";

export default function AuthLayout() {
  const signup = useLocation().pathname === "/signup";
  const authenticated = useAuthStore((s) => !!s.authUser);
  const reduced = useThemeStore((s) => s.reduceMotion);
  const [intro, setIntro] = useState(
    () => !reduced && !matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  const [leave, setLeave] = useState(authenticated);

  useEffect(() => {
    const media = matchMedia("(prefers-reduced-motion: reduce)");
    const skip = () => setIntro(false);
    media.addEventListener("change", skip);
    return () => media.removeEventListener("change", skip);
  }, []);

  // Keep the confirmation visible while the destination chunk loads.

  useEffect(() => {
    if (!authenticated) return;
    const duration = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--slow"));
    const delay = reduced || matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : duration * 2;
    const timer = setTimeout(() => setLeave(true), delay);
    return () => clearTimeout(timer);
  }, [authenticated, reduced]);
  if (leave) return <Navigate to="/" replace />;

  return (
    <main className="access" data-signup={signup} data-complete={authenticated}>
      <aside className="welcome">
        <div className="wordmark">
          <img src="/talkly-logo.svg" alt="" />
          Talkly
        </div>
        <ConversationArt />
      </aside>
      <AppearanceToggle lamp />
      <section
        className="account"
        aria-labelledby="account-heading"
        inert={authenticated}
        onFocusCapture={() => setIntro(false)}
      >
        <div className="card-surface" aria-hidden="true" />
        {intro && !reduced && !authenticated && (
          <button
            type="button"
            tabIndex={-1}
            className="first-hello"
            aria-label="Skip greeting"
            onClick={() => setIntro(false)}
            onAnimationEnd={(event) => {
              if (event.animationName === "open-account") setIntro(false);
            }}
          >
            <span className="first-dots">
              <i />
              <i />
              <i />
            </span>
            <span className="first-message">Hello from Talkly 👋</span>
          </button>
        )}
        <div className="account-content">
          <div key={signup ? "join" : "return"} className="account-title">
            <h1 id="account-heading">{signup ? "Create account" : "Welcome back"}</h1>
            <p>
              {signup ? "Join Talkly and start chatting." : "Sign in to pick up where you left off."}
            </p>
          </div>
          <nav aria-label="Account access">
            <NavLink to="/login">Sign in</NavLink>
            <NavLink to="/signup">Sign up</NavLink>
          </nav>
          <Outlet />
          <div className="alternative">
            <div className="or">or continue with</div>
            <GoogleSignIn />
          </div>
        </div>
      </section>
    </main>
  );
}
