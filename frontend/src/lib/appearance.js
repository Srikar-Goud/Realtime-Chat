import {flushSync} from "react-dom";
import {useThemeStore} from "../store/useThemeStore";
let transitioning=false;
export function toggleAppearance(origin){
 if(transitioning)return;
 const store=useThemeStore.getState();
 const next=store.theme==="light"?"dark":"light";
 const apply=()=>flushSync(()=>useThemeStore.getState().setTheme(next));
 if(!origin||!document.startViewTransition||store.reduceMotion||matchMedia("(prefers-reduced-motion: reduce)").matches){apply();return;}
 const {left,top,width,height}=origin.getBoundingClientRect();
 const x=left+width/2,y=top+height/2;
 const radius=Math.hypot(Math.max(x,innerWidth-x),Math.max(y,innerHeight-y));
 transitioning=true;
 document.documentElement.classList.add("talkly-theme-transition");
 try{
  const transition=document.startViewTransition(apply);
  transition.ready.then(()=>{
   document.documentElement.animate({clipPath:[`circle(0px at ${x}px ${y}px)`,`circle(${radius}px at ${x}px ${y}px)`]},{duration:500,easing:"cubic-bezier(.22,.75,.25,1)",pseudoElement:"::view-transition-new(root)"});
  }).catch(()=>{});
  transition.finished.catch(()=>{}).finally(()=>{transitioning=false;document.documentElement.classList.remove("talkly-theme-transition");});
 }catch{transitioning=false;document.documentElement.classList.remove("talkly-theme-transition");apply();}
}
