import {useEffect,useRef,useState} from "react";
import {Phone,PhoneOff,Mic,MicOff,Video,VideoOff} from "lucide-react";
import {useAuthStore} from "../store/useAuthStore";
import toast from "react-hot-toast";
const iceServers=[{urls:"stun:stun.l.google.com:19302"}];
export default function CallOverlay(){
 const socket=useAuthStore(s=>s.socket);
 const [call,setCall]=useState(null),[muted,setMuted]=useState(false),[camera,setCamera]=useState(true);
 const current=useRef(null),pc=useRef(null),local=useRef(null),remote=useRef(null),localEl=useRef(null),remoteEl=useRef(null),pending=useRef([]),generation=useRef(0),timer=useRef(null);
 const update=c=>{current.current=c;setCall(c);};
 const cleanup=()=>{generation.current++;clearTimeout(timer.current);const old=pc.current;pc.current=null;old?.close();local.current?.getTracks().forEach(t=>t.stop());local.current=null;remote.current=null;pending.current=[];update(null);setMuted(false);setCamera(true);};
 const end=()=>{if(current.current?.id)socket?.emit("call:end",{id:current.current.id});cleanup();window.dispatchEvent(new Event("talkly-calls-refresh"));};
 const attach=()=>{if(localEl.current)localEl.current.srcObject=local.current;if(remoteEl.current)remoteEl.current.srcObject=remote.current;};
 useEffect(()=>{attach();},[call?.phase,call?.id]);
 useEffect(()=>{
  if(!socket)return;
  const emitAck=(event,data)=>new Promise((resolve,reject)=>socket.timeout(8000).emit(event,data,(err,r)=>err?reject(Error("Call request timed out")):r?.error?reject(Error(r.error)):resolve(r)));
  const prepare=async(c)=>{
   const seq=generation.current;
   const stream=await navigator.mediaDevices.getUserMedia({audio:true,video:c.kind==="video"});
   if(seq!==generation.current){stream.getTracks().forEach(t=>t.stop());throw Error("Call cancelled");}
   local.current=stream;const conn=new RTCPeerConnection({iceServers});pc.current=conn;
   stream.getTracks().forEach(t=>conn.addTrack(t,stream));
   conn.onicecandidate=e=>{if(e.candidate&&current.current?.id)socket.emit("call:ice",{id:current.current.id,value:e.candidate.toJSON()});};
   conn.ontrack=e=>{remote.current=e.streams[0]||new MediaStream([e.track]);attach();};
   conn.onconnectionstatechange=()=>{if(conn!==pc.current)return;if(conn.connectionState==="connected"){clearTimeout(timer.current);update({...current.current,phase:"connected"});}if(conn.connectionState==="failed"){toast.error("Call connection failed");end();}};
   attach();return conn;
  };
  const start=async e=>{
   if(current.current||!socket.connected)return;
   const c={...e.detail,phase:"preparing",id:null};update(c);const seq=generation.current;
   try{await prepare(c);const result=await emitAck("call:invite",{peer:c.peer._id,kind:c.kind});if(seq!==generation.current){socket.emit("call:end",{id:result.id});return;}update({...c,id:result.id,phase:"ringing"});}
   catch(err){if(seq===generation.current){toast.error(err.message||"Could not start call");cleanup();}}
  };
  const incoming=c=>{if(current.current){socket.emit("call:decline",{id:c.id});return;}update({...c,phase:"incoming"});};
  const accepted=async({id})=>{if(current.current?.id!==id||!pc.current)return;try{update({...current.current,phase:"connecting"});const conn=pc.current;const offer=await conn.createOffer();await conn.setLocalDescription(offer);socket.emit("call:offer",{id,value:conn.localDescription.toJSON()});if(current.current?.phase!=="connected")timer.current=setTimeout(()=>{toast.error("Connection timed out");end();},25000);}catch{end();}};
  const flush=async conn=>{for(const v of pending.current.splice(0))await conn.addIceCandidate(v);};
  const offer=async({id,value})=>{if(current.current?.id!==id||!pc.current)return;try{const conn=pc.current;await conn.setRemoteDescription(value);await flush(conn);await conn.setLocalDescription(await conn.createAnswer());socket.emit("call:answer",{id,value:conn.localDescription.toJSON()});}catch{end();}};
  const answer=async({id,value})=>{if(current.current?.id!==id||!pc.current)return;try{await pc.current.setRemoteDescription(value);await flush(pc.current);}catch{end();}};
  const ice=async({id,value})=>{if(current.current?.id!==id)return;try{if(pc.current?.remoteDescription)await pc.current.addIceCandidate(value);else if(pending.current.length<256)pending.current.push(value);}catch{console.warn("ICE candidate rejected");}};
  const ended=({id,status})=>{if(current.current?.id!==id)return;cleanup();if(status==="missed"||status==="declined")toast(status==="missed"?"Call unanswered":"Call declined");window.dispatchEvent(new Event("talkly-calls-refresh"));};
  const accept=async()=>{const c=current.current;if(c?.phase!=="incoming")return;update({...c,phase:"preparing"});const seq=generation.current;try{await prepare(c);await emitAck("call:accept",{id:c.id});if(seq!==generation.current)return;if(current.current?.phase!=="connected")update({...c,phase:"connecting"});timer.current=setTimeout(()=>{toast.error("Connection timed out");end();},25000);}catch(err){if(seq===generation.current){toast.error(err.message);end();}}};
  const decline=()=>{if(current.current?.id)socket.emit("call:decline",{id:current.current.id});cleanup();};
  const handlers={"call:incoming":incoming,"call:accepted":accepted,"call:offer":offer,"call:answer":answer,"call:ice":ice,"call:end":ended,disconnect:cleanup};
  for(const [event,fn] of Object.entries(handlers))socket.on(event,fn);
  window.addEventListener("talkly-call",start);window.addEventListener("talkly-accept",accept);window.addEventListener("talkly-decline",decline);
  return()=>{for(const [event,fn] of Object.entries(handlers))socket.off(event,fn);window.removeEventListener("talkly-call",start);window.removeEventListener("talkly-accept",accept);window.removeEventListener("talkly-decline",decline);end();};
 },[socket]);
 if(!call)return null;
 const toggleMic=()=>{local.current?.getAudioTracks().forEach(t=>t.enabled=muted);setMuted(!muted);};
 const toggleCam=()=>{local.current?.getVideoTracks().forEach(t=>t.enabled=!camera);setCamera(!camera);};
 return <div role="dialog" aria-modal="true" aria-label="Talkly call" className="fixed inset-0 z-[9999] bg-[#17151f] text-white flex flex-col items-center justify-center gap-5 p-5">
 <div className="relative w-full max-w-xl flex items-center justify-center min-h-48">{call.kind==="video"?<><video ref={remoteEl} autoPlay playsInline className="w-full max-h-[60dvh] rounded-3xl bg-black"/><video ref={localEl} autoPlay playsInline muted className="absolute bottom-2 right-2 w-28 rounded-xl bg-black"/></>:<audio ref={remoteEl} autoPlay/>}{(call.kind==="voice"||call.phase!=="connected")&&<img src={call.peer.profilePic||"/default-avatar.svg"} className="absolute size-24 rounded-full object-cover" alt=""/>}</div>
 <h2 className="text-2xl font-bold">{call.peer.fullName}</h2><p role="status">{({incoming:"Incoming "+call.kind+" call",preparing:"Requesting media…",ringing:"Ringing…",connecting:"Connecting…",connected:"Connected"})[call.phase]}</p>
 <div className="flex gap-4">{call.phase==="incoming"?<><button className="btn btn-circle btn-error" aria-label="Decline" onClick={()=>window.dispatchEvent(new Event("talkly-decline"))}><PhoneOff/></button><button className="btn btn-circle btn-success" aria-label="Accept" onClick={()=>window.dispatchEvent(new Event("talkly-accept"))}><Phone/></button></>:<><button className="btn btn-circle" aria-label="Toggle microphone" disabled={!local.current} onClick={toggleMic}>{muted?<MicOff/>:<Mic/>}</button>{call.kind==="video"&&<button className="btn btn-circle" aria-label="Toggle camera" disabled={!local.current} onClick={toggleCam}>{camera?<Video/>:<VideoOff/>}</button>}<button className="btn btn-circle btn-error" aria-label="End call" onClick={end}><PhoneOff/></button></>}</div>
 </div>;
}