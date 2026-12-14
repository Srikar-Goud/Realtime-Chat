import {useEffect,useRef,useState} from "react";
import {Palette,Check} from "lucide-react";
import {useThemeStore} from "../store/useThemeStore";
const themes=[["emerald","Emerald","#27d7ad"],["ocean","Ocean","#38bdf8"],["midnight","Midnight","#a78bfa"]];
export default function ThemePicker(){
 const {theme,setTheme}=useThemeStore();
 const [open,setOpen]=useState(false);
 const menu=useRef(null),trigger=useRef(null);
 useEffect(()=>{
  if(!open)return;
  const outside=e=>{if(!menu.current?.contains(e.target))setOpen(false);};
  const key=e=>{if(e.key==="Escape"){setOpen(false);trigger.current?.focus();}};
  document.addEventListener("pointerdown",outside);document.addEventListener("keydown",key);
  return()=>{document.removeEventListener("pointerdown",outside);document.removeEventListener("keydown",key);};
 },[open]);
 return <div className="relative" ref={menu}>
  <button ref={trigger} type="button" className="btn btn-ghost btn-circle talkly-palette" aria-label="Choose theme" aria-expanded={open} onClick={()=>setOpen(v=>!v)}><Palette size={21}/></button>
  {open&&<div className="talkly-fast-menu talkly-theme-menu bg-base-100 border border-base-300 rounded-2xl shadow-xl" role="group" aria-label="Color themes">
   <p className="px-3 py-2 text-xs opacity-70">Appearance</p>
   {themes.map(([id,label,color])=><button type="button" key={id} aria-pressed={theme===id} onClick={()=>{setTheme(id);setOpen(false);trigger.current?.focus();}} className="talkly-theme-option"><span className="talkly-theme-swatch" style={{background:color}}/>{label}{theme===id&&<Check size={17} className="ml-auto text-primary"/>}</button>)}
  </div>}
 </div>;
}
