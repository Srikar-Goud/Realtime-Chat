import mongoose from "mongoose";
import User from "../models/user.model.js";
import Call from "../models/call.model.js";
const active=new Map(),busy=new Map(),attempts=new Map();
const valid=id=>typeof id==="string"&&/^[a-f0-9]{24}$/i.test(id);
export function registerCalls(io,socket,getSocket){
 const me=socket.data.userId;
 const emit=(id,event,payload)=>io.to(id).emit(event,payload);
 const finish=(c,status)=>{if(!active.has(c.id))return;clearTimeout(c.timer);active.delete(c.id);busy.delete(c.caller);busy.delete(c.callee);emit(c.a,"call:end",{id:c.id,status});emit(c.b,"call:end",{id:c.id,status});Call.updateOne({_id:c.id},{$set:{status,endedAt:new Date()}}).catch(e=>console.error("Call log update",e.message));};
 const participant=c=>c&&(c.a===socket.id||c.b===socket.id);
 const other=c=>c.a===socket.id?c.b:c.a;
 socket.on("call:invite",async(data,reply)=>{
  const ack=typeof reply==="function"?reply:()=>{};
  const peer=data?.peer,kind=data?.kind;
  if(!valid(peer)||peer===me||!["voice","video"].includes(kind))return ack({error:"Invalid call"});
  const now=Date.now(),last=attempts.get(me)||0;if(now-last<2000)return ack({error:"Try again shortly"});attempts.set(me,now);
  if(busy.has(me)||busy.has(peer))return ack({error:"User busy"});
  const target=getSocket(peer);if(!target)return ack({error:"User offline"});
  busy.set(me,true);busy.set(peer,true);
  try{
   const users=await User.find({_id:{$in:[me,peer]}}).select("fullName profilePic blockedUsers").lean();
   const a=users.find(u=>String(u._id)===me),b=users.find(u=>String(u._id)===peer);
   if(!a||!b||(a.blockedUsers||[]).some(x=>String(x)===peer)||(b.blockedUsers||[]).some(x=>String(x)===me)||!socket.connected||getSocket(peer)!==target)throw Error("Call unavailable");
   const row=await Call.create({caller:me,callee:peer,kind});
   const c={id:String(row._id),caller:me,callee:peer,a:socket.id,b:target,kind,accepted:false,timer:null};active.set(c.id,c);
   c.timer=setTimeout(()=>finish(c,"missed"),30000);
   ack({id:c.id});emit(target,"call:incoming",{id:c.id,kind,peer:{_id:me,fullName:a.fullName,profilePic:a.profilePic}});
  }catch(e){busy.delete(me);busy.delete(peer);ack({error:"Call unavailable"});}
 });
 socket.on("call:accept",async(data,reply)=>{
  const ack=typeof reply==="function"?reply:()=>{},c=active.get(data?.id);
  if(!c||c.b!==socket.id||c.accepted)return ack({error:"Call unavailable"});
  c.accepted=true;clearTimeout(c.timer);c.timer=setTimeout(()=>finish(c,"ended"),4*60*60*1000);
  Call.updateOne({_id:c.id,status:"ringing"},{$set:{status:"accepted",acceptedAt:new Date()}}).catch(e=>console.error(e.message));
  ack({ok:true});emit(c.a,"call:accepted",{id:c.id});
 });
 socket.on("call:decline",data=>{const c=active.get(data?.id);if(c&&c.b===socket.id&&!c.accepted)finish(c,"declined");});
 socket.on("call:end",data=>{const c=active.get(data?.id);if(participant(c))finish(c,c.accepted?"ended":"missed");});
 for(const event of ["call:offer","call:answer","call:ice"])socket.on(event,data=>{
  const c=active.get(data?.id);if(!participant(c)||!c.accepted)return;
  if(event==="call:offer"&&c.a!==socket.id||event==="call:answer"&&c.b!==socket.id)return;
  const value=data?.value;if(!value||typeof value!=="object"||JSON.stringify(value).length>64000)return;
  emit(other(c),event,{id:c.id,value});
 });
 socket.on("disconnect",()=>{attempts.delete(me);for(const c of active.values())if(participant(c))finish(c,c.accepted?"ended":"missed");});
}
