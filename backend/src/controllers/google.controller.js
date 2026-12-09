import jwt from "jsonwebtoken";
import {randomBytes} from "node:crypto";
import bcrypt from "bcryptjs";
import User from "../models/user.model.js";
import {generateToken} from "../lib/utils.js";
const audience=()=>process.env.GOOGLE_CLIENT_ID||"967913739472-a483spk6is3djqnh3qvtmraibnho725e.apps.googleusercontent.com";
let keys=null,expires=0,inflight=null;
async function publicKeys(){
 if(keys&&Date.now()<expires)return keys;
 if(!inflight)inflight=(async()=>{const response=await fetch("https://www.googleapis.com/oauth2/v1/certs",{signal:AbortSignal.timeout(8000)});if(!response.ok)throw new Error("Google keys unavailable");const data=await response.json();keys=data;const age=Number(response.headers.get("cache-control")?.match(/max-age=(\d+)/)?.[1]||300);expires=Date.now()+Math.min(age,86400)*1000;return keys;})().finally(()=>{inflight=null;});
 return inflight;
}
async function identity(credential){
 if(typeof credential!=="string"||credential.length>12000)throw new Error("Invalid credential");
 const decoded=jwt.decode(credential,{complete:true});if(decoded?.header?.alg!=="RS256"||typeof decoded.header.kid!=="string")throw new Error("Invalid token header");
 const certs=await publicKeys();const cert=Object.hasOwn(certs,decoded.header.kid)?certs[decoded.header.kid]:null;if(!cert)throw new Error("Unknown signing key");
 const p=jwt.verify(credential,cert,{algorithms:["RS256"],audience:audience(),issuer:["accounts.google.com","https://accounts.google.com"]});
 if(typeof p.sub!=="string"||!p.sub||!Number.isFinite(p.exp)||!Number.isFinite(p.iat)||p.iat>Date.now()/1000+60||p.email_verified!==true||typeof p.email!=="string")throw new Error("Unverified identity");
 return p;
}
const safe=u=>({_id:u._id,fullName:u.fullName,email:u.email,profilePic:u.profilePic,bio:u.bio,role:u.role,googleLinked:!!u.googleSub});
export const googleLogin=async(req,res)=>{
 let p;try{p=await identity(req.body.credential);}catch{return res.status(401).json({message:"Google verification failed. Try again."});}
 try{
 let user=await User.findOne({googleSub:p.sub});
 if(!user){
 const email=p.email.trim().toLowerCase();
 const existing=await User.findOne({email:{$regex:"^"+email.replace(/[.*+?^$(){}|[\]\\]/g,"\\$&")+"$",$options:"i"}});
 if(existing)return res.status(409).json({message:"This email already has a Talkly account. Sign in with your password, then link Google in Settings → Account."});
 user=await User.create({email,fullName:typeof p.name==="string"&&p.name.trim()?p.name.trim().slice(0,100):email.split("@")[0],password:await bcrypt.hash(randomBytes(32).toString("hex"),10),googleSub:p.sub,role:"user"});
 }
 generateToken(user._id,res);res.json(safe(user));
 }catch(e){if(e.code===11000)return res.status(409).json({message:"Account already exists. Please sign in again."});console.error("Google sign-in failed",e.message);res.status(500).json({message:"Could not sign in with Google"});}
};
export const linkGoogle=async(req,res)=>{
 let p;try{p=await identity(req.body.credential);}catch{return res.status(401).json({message:"Google verification failed"});}
 try{
 if(p.email.trim().toLowerCase()!==req.user.email.trim().toLowerCase())return res.status(400).json({message:"Choose the Google account matching your Talkly email"});
 if(req.user.googleSub&&req.user.googleSub!==p.sub)return res.status(409).json({message:"A different Google account is already linked"});
 const user=await User.findOneAndUpdate({_id:req.user._id,$or:[{googleSub:{$exists:false}},{googleSub:null},{googleSub:p.sub}]},{$set:{googleSub:p.sub}},{new:true});
 if(!user)return res.status(409).json({message:"Account linking conflict"});
 res.json(safe(user));
 }catch(e){res.status(e.code===11000?409:500).json({message:"Could not link Google account"});}
};