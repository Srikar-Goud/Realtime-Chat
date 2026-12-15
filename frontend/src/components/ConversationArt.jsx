import {useEffect,useRef} from "react";
import {CheckCheck,MessageCircle} from "lucide-react";
import {useThemeStore} from "../store/useThemeStore";
export default function ConversationArt({compact=false}){
 const root=useRef(null),frame=useRef(0),point=useRef(null),reduced=useThemeStore(s=>s.reduceMotion);
 const reset=()=>{cancelAnimationFrame(frame.current);frame.current=0;root.current?.style.removeProperty("--art-x");root.current?.style.removeProperty("--art-y");root.current?.style.removeProperty("--art-lit");};
 useEffect(()=>{reset();return reset;},[reduced]);
 const move=e=>{
  if(reduced||e.pointerType!=="mouse"||window.matchMedia("(prefers-reduced-motion: reduce)").matches)return;
  point.current={x:e.clientX,y:e.clientY};
  if(frame.current)return;
  frame.current=requestAnimationFrame(()=>{frame.current=0;const el=root.current;if(!el)return;const r=el.getBoundingClientRect(),x=Math.max(-1,Math.min(1,(point.current.x-r.left)/r.width*2-1)),y=Math.max(-1,Math.min(1,(point.current.y-r.top)/r.height*2-1));el.style.setProperty("--art-x",String(x));el.style.setProperty("--art-y",String(y));el.style.setProperty("--art-lit","1");});
 };
 return <div ref={root} onPointerMove={move} onPointerLeave={reset} className={"talkly-conversation-art "+(compact?"is-compact":"")} aria-hidden="true">
  <div className="talkly-art-spot"/><div className="talkly-art-orbit"/><div className="talkly-art-orb"/>
  <div className="talkly-art-layer art-layer-one"><div className="talkly-art-bubble art-incoming">{compact?<><MessageCircle size={23}/><span className="art-dots"><i/><i/><i/></span></>:<><span className="talkly-art-avatar">A</span><span>Hey! How's your day? 👋<small>Just now</small></span></>}</div></div>
  <div className="talkly-art-layer art-layer-two"><div className="talkly-art-bubble art-outgoing">{compact?<><span className="art-lines"><i/><i/></span><CheckCheck size={19}/></>:<>Better now! 😊 <CheckCheck size={15}/></>}</div></div>
  <div className="talkly-art-layer art-layer-three"><div className="talkly-art-typing"><i/><i/><i/></div></div>
 </div>;
}
