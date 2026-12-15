import {useLayoutEffect,useRef,useState} from "react";
import {useThemeStore} from "../store/useThemeStore";
import {Outlet,useLocation} from "react-router-dom";
import AppearanceToggle from "./AppearanceToggle";
import ConversationArt from "./ConversationArt";
export default function AuthLayout(){
 const {pathname}=useLocation(),signup=pathname==="/signup";
 const previous=useRef(pathname);
 const reduced=useThemeStore(s=>s.reduceMotion);
 const [sweep,setSweep]=useState(null);
 useLayoutEffect(()=>{
  if(previous.current!==pathname){previous.current=pathname;setSweep(reduced||matchMedia("(prefers-reduced-motion: reduce)").matches||matchMedia("(max-width: 767px)").matches?null:{path:pathname});}
 },[pathname,reduced]);
 return <main className="talkly-liquid-auth talkly-full-auth">
  <div className="talkly-auth-brand"><img src="/talkly-logo.svg" alt=""/><strong>Talkly</strong></div><AppearanceToggle lamp/>
  <div className={"talkly-liquid-shell "+(signup?"is-signup":"")}>
   <aside className="talkly-liquid-art" aria-hidden="true">
    <div className="talkly-liquid-copy"><div className="talkly-liquid-kicker">YOUR PEOPLE. YOUR SPACE.</div><h2>Every connection starts with a <em>hello.</em></h2><p>A little closer, wherever you are.</p><ConversationArt/></div>
   </aside>
   <section className="talkly-liquid-form"><Outlet/></section>
   {sweep&&<svg key={sweep.path} className={"talkly-liquid-sweep "+(signup?"to-right":"to-left")} viewBox="0 0 360 640" preserveAspectRatio="none" aria-hidden="true" onAnimationEnd={()=>setSweep(null)}><path d="M30 0H320C400 120 260 210 332 340S300 520 345 640H12C-40 510 80 440 18 300S85 100 30 0Z" fill="currentColor"/></svg>}
  </div>
 </main>;
}
