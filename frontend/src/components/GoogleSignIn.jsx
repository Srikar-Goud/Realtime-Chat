import {useEffect,useRef,useState} from "react";
import {useAuthStore} from "../store/useAuthStore";
const clientId=import.meta.env.VITE_GOOGLE_CLIENT_ID||"967913739472-a483spk6is3djqnh3qvtmraibnho725e.apps.googleusercontent.com";
let scriptPromise;
function loadGoogle(){
 if(window.google?.accounts?.id)return Promise.resolve(window.google.accounts.id);
 if(!scriptPromise)scriptPromise=new Promise((resolve,reject)=>{const script=document.createElement("script");script.src="https://accounts.google.com/gsi/client";script.async=true;script.onload=()=>window.google?.accounts?.id?resolve(window.google.accounts.id):reject(new Error("Google SDK unavailable"));script.onerror=()=>{script.remove();reject(new Error("Google SDK unavailable"));};document.head.appendChild(script);}).catch(e=>{scriptPromise=null;throw e;});
 return scriptPromise;
}
export default function GoogleSignIn({link=false}){
 const host=useRef(null);
 const [error,setError]=useState(false),[attempt,setAttempt]=useState(0);
 const busy=useAuthStore(s=>s.isGoogleLoading||s.isLoggingIn||s.isSigningUp);
 useEffect(()=>{let alive=true;const node=host.current;setError(false);loadGoogle().then(api=>{if(!alive||!node)return;api.initialize({client_id:clientId,callback:r=>{if(alive&&r.credential)useAuthStore.getState().googleSignIn(r.credential,link);},auto_select:false});node.replaceChildren();api.renderButton(node,{theme:"outline",size:"large",shape:"pill",text:link?"continue_with":"signin_with",width:Math.min(320,Math.max(200,Math.floor(node.clientWidth||300))),logo_alignment:"left"});}).catch(()=>{if(alive)setError(true);});return()=>{alive=false;node?.replaceChildren();};},[link,attempt]);
 return <div className="flex flex-col items-center gap-2"><div ref={host} className={"talkly-google-button w-full flex justify-center "+(busy?"pointer-events-none opacity-60":"")} aria-busy={busy}/>{error&&<button type="button" className="btn btn-outline btn-sm" onClick={()=>setAttempt(x=>x+1)}>Retry Google sign-in</button>}{busy&&<span className="text-xs opacity-70" role="status">Signing in…</span>}</div>;
}