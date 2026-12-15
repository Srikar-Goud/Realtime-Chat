import {useRef} from "react";
import {Moon,Sun} from "lucide-react";
import {useThemeStore} from "../store/useThemeStore";
import {toggleAppearance} from "../lib/appearance";
export default function AppearanceToggle({lamp=false}){
 const ref=useRef(null),theme=useThemeStore(s=>s.theme);
 const light=theme==="light";
 return <button type="button" ref={ref} className={lamp?"talkly-hanging-lamp":"btn btn-circle btn-ghost talkly-mode-toggle"} aria-label={light?"Switch to dark mode":"Switch to light mode"} aria-pressed={!light} onClick={()=>toggleAppearance(lamp?ref.current?.querySelector(".lamp-glass"):ref.current)}>
 {lamp?<svg viewBox="0 0 76 132" aria-hidden="true"><path d="M38 0V64" stroke="currentColor" opacity=".7" strokeWidth="2"/><circle className="lamp-halo" cx="38" cy="91" r="33"/><rect x="28" y="59" width="20" height="14" rx="4" fill="#64748b"/><path className="lamp-glass" d="M28 71C11 77 12 98 26 107Q38 116 50 107C64 98 65 77 48 71Z"/><path className="lamp-filament" d="M31 75V89L38 97L45 89V75"/>{!light&&<path className="lamp-crack" d="M37 73L30 85L41 92L33 110M41 92L50 84"/>}</svg>:light?<Moon size={21}/>:<Sun size={21}/>}
 </button>;
}
