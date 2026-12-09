import {useEffect,useRef} from "react";
import {useThemeStore} from "../store/useThemeStore";
export default function AuthBackdrop(){
 const ref=useRef(null),raf=useRef(0);
 const reduced=useThemeStore(s=>s.reduceMotion);
 useEffect(()=>{
  const el=ref.current;
  if(!el||reduced||window.matchMedia("(prefers-reduced-motion: reduce)").matches||!window.matchMedia("(pointer:fine)").matches)return;
  const move=e=>{if(e.pointerType!=="mouse")return;cancelAnimationFrame(raf.current);raf.current=requestAnimationFrame(()=>{el.style.setProperty("--spot-x",e.clientX+"px");el.style.setProperty("--spot-y",e.clientY+"px");el.style.setProperty("--spot-opacity","1");});};
  const hide=()=>el.style.setProperty("--spot-opacity","0");
  window.addEventListener("pointermove",move,{passive:true});document.addEventListener("pointerleave",hide);
  return()=>{cancelAnimationFrame(raf.current);window.removeEventListener("pointermove",move);document.removeEventListener("pointerleave",hide);hide();};
 },[reduced]);
 return <div ref={ref} className="talkly-auth-backdrop" aria-hidden="true"><div className="talkly-aurora one"/><div className="talkly-aurora two"/><div className="talkly-aurora three"/><div className="talkly-auth-dots"/><div className="talkly-auth-spot"/></div>;
}