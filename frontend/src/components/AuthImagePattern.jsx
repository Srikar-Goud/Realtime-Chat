import {useRef,useEffect} from "react";
import {MessageCircle,Mic,CheckCheck,Heart,Image,Users} from "lucide-react";
import {useThemeStore} from "../store/useThemeStore";
export default function AuthImagePattern({title,subtitle}){
 const panel=useRef(null),glow=useRef(null),frame=useRef(0);
 const reduced=useThemeStore(s=>s.reduceMotion);
 useEffect(()=>()=>cancelAnimationFrame(frame.current),[]);
 const move=e=>{
  if(reduced||e.pointerType!=="mouse"||window.matchMedia("(prefers-reduced-motion: reduce)").matches)return;
  const rect=panel.current.getBoundingClientRect(),x=e.clientX-rect.left,y=e.clientY-rect.top;
  cancelAnimationFrame(frame.current);
  frame.current=requestAnimationFrame(()=>{if(glow.current){glow.current.style.transform="translate3d("+(x-160)+"px,"+(y-160)+"px,0)";glow.current.style.opacity="1";}});
 };
 const leave=()=>{cancelAnimationFrame(frame.current);if(glow.current)glow.current.style.opacity="0";};
 return <aside ref={panel} onPointerMove={move} onPointerLeave={leave} className="talkly-auth-art" aria-hidden="true">
 <div className="talkly-auth-grid"/><div ref={glow} className="talkly-auth-glow"/>
 <div className="talkly-auth-content">
 <div className="talkly-auth-eyebrow"><span/> A little closer, wherever you are.</div>
 <div className="talkly-auth-scene">
 <div className="talkly-auth-orbit orbit-one"/><div className="talkly-auth-orbit orbit-two"/>
 <div className="talkly-auth-demo">
 <div className="talkly-demo-header"><div className="talkly-demo-avatar">A</div><div><strong>Alex</strong><small>● Online</small></div><MessageCircle size={20}/></div>
 <div className="talkly-demo-chat"><div className="talkly-demo-bubble received">Hey! It's been a while 👋</div><div className="talkly-demo-bubble sent">Let's catch up!</div><div className="talkly-demo-bubble received talkly-demo-voice"><Mic size={17}/><span className="talkly-wave">{[9,15,22,12,26,19,10,23,15,8,17,12].map((h,i)=><i key={i} style={{height:h}}/>)}</span><small>0:18</small></div><div className="talkly-demo-seen"><CheckCheck size={14}/> Seen</div></div>
 <div className="talkly-demo-composer">Message... <span>➤</span></div></div>
 <div className="talkly-float talkly-float-heart"><Heart size={22} fill="currentColor"/></div><div className="talkly-float talkly-float-photo"><Image size={22}/></div><div className="talkly-float talkly-float-friends"><Users size={22}/></div>
 </div><h2>{title}</h2><p>{subtitle}</p>
 </div></aside>;
}