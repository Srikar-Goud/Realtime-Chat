import express from "express";
import mongoose from "mongoose";
import {protectRoute} from "../middleware/auth.middleware.js";
import {Group,GroupMessage} from "../models/group.model.js";
import User from "../models/user.model.js";
import {io,getReceiverSocketId} from "../lib/socket.js";
const router=express.Router();
router.use(protectRoute);
router.get("/",async(req,res)=>{try{res.json(await Group.find({members:req.user._id}).sort({updatedAt:-1}).populate("members","fullName profilePic").lean());}catch{res.status(500).json({message:"Could not load groups"});}});
router.post("/",async(req,res)=>{try{
const {name,members}=req.body;
if(typeof name!=="string"||!name.trim()||name.trim().length>80||!Array.isArray(members)||members.length>49||members.some(v=>typeof v!=="string"||!mongoose.isValidObjectId(v)))return res.status(400).json({message:"Invalid group"});
const ids=[...new Set(members.map(v=>v.toLowerCase()).filter(v=>v!==String(req.user._id)))];
if(!ids.length)return res.status(400).json({message:"Select at least one other member"});
const users=await User.find({_id:{$in:ids}}).select("blockedUsers").lean();
if(users.length!==ids.length||users.some(u=>(req.user.blockedUsers||[]).some(v=>String(v)===String(u._id))||(u.blockedUsers||[]).some(v=>String(v)===String(req.user._id))))return res.status(400).json({message:"A selected contact is unavailable"});
const group=await Group.create({name:name.trim(),owner:req.user._id,members:[req.user._id,...ids]});
for(const member of group.members){const sid=getReceiverSocketId(String(member));if(sid)io.to(sid).emit("groupsChanged");}
res.status(201).json(await group.populate("members","fullName profilePic"));
}catch(e){console.error(e);res.status(500).json({message:"Could not create group"});}});
router.get("/:id/messages",async(req,res)=>{try{
if(!mongoose.isValidObjectId(req.params.id)||!await Group.exists({_id:req.params.id,members:req.user._id}))return res.status(404).json({message:"Group unavailable"});
const rows=await GroupMessage.find({group:req.params.id}).sort({createdAt:-1,_id:-1}).limit(100).populate("sender","fullName profilePic").lean();res.json(rows.reverse());
}catch{res.status(500).json({message:"Could not load messages"});}});
router.post("/:id/messages",async(req,res)=>{try{
const text=req.body.text;if(typeof text!=="string"||!text.trim()||text.length>4000)return res.status(400).json({message:"Invalid message"});
const group=mongoose.isValidObjectId(req.params.id)&&await Group.findOne({_id:req.params.id,members:req.user._id});if(!group)return res.status(404).json({message:"Group unavailable"});
const message=await GroupMessage.create({group:group._id,sender:req.user._id,text:text.trim()});
await Group.updateOne({_id:group._id},{$set:{updatedAt:new Date()}});
const payload=await message.populate("sender","fullName profilePic");
for(const member of group.members){const sid=getReceiverSocketId(String(member));if(sid)io.to(sid).emit("groupMessage",payload);}
res.status(201).json(payload);
}catch{res.status(500).json({message:"Could not send group message"});}});
export default router;