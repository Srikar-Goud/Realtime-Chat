import {timed} from "../lib/timing.js";
import mongoose from "mongoose";
import Status from "../models/status.model.js";
import {io,getReceiverSocketId} from "../lib/socket.js";
import User from "../models/user.model.js";
import cloudinary from "../lib/cloudinary.js";
const allowed=async(req)=>{const others=await User.find({blockedUsers:req.user._id}).select("_id").lean();return {owner:{$nin:[...(req.user.blockedUsers||[]),...others.map(u=>u._id)]},expiresAt:{$gt:new Date()}};};
const safeStatus=s=>({_id:s._id,owner:s.owner,image:s.image,caption:s.caption,createdAt:s.createdAt,expiresAt:s.expiresAt});
export const listStatus=async(req,res)=>{
 try{
  const me=req.user._id;
  const rows=await timed(res,"status_aggregate",()=>Status.aggregate([
   {$match:{expiresAt:{$gt:new Date()},owner:{$nin:req.user.blockedUsers||[]}}},
   {$sort:{createdAt:-1}},
   {$lookup:{from:User.collection.name,localField:"owner",foreignField:"_id",pipeline:[{$match:{blockedUsers:{$ne:me}}},{$project:{fullName:1,profilePic:1}}],as:"owner"}},
   {$unwind:"$owner"},
   {$project:{owner:1,image:1,caption:1,createdAt:1,expiresAt:1,viewed:{$in:[me,{$ifNull:["$viewers",[]]}]},myReaction:{$ifNull:[{$getField:{field:String(me),input:{$ifNull:["$reactions",{}]}}},""]},viewCount:{$cond:[{$eq:["$owner._id",me]},{$size:{$ifNull:["$viewers",[]]}},"$REMOVE"]}}}
  ]));
  res.json(rows);
 }catch(e){console.error("Status list query failed",e.message);res.status(500).json({message:"Could not load statuses"});}
};
export const createStatus=async(req,res)=>{try{const {image,caption=""}=req.body;if(typeof image!=="string"||!/^data:image\/(jpeg|png|webp);base64,/i.test(image)||image.length>7500000||typeof caption!=="string"||caption.length>300)return res.status(400).json({message:"Invalid photo or caption"});const uploaded=await cloudinary.uploader.upload(image);const s=await Status.create({owner:req.user._id,image:uploaded.secure_url,caption,expiresAt:new Date(Date.now()+86400000)});res.status(201).json(safeStatus(s));
 const recipients=await User.find({_id:{$nin:[req.user._id,...(req.user.blockedUsers||[])]},blockedUsers:{$ne:req.user._id}}).select("_id").lean();for(const user of recipients){const socketId=getReceiverSocketId(String(user._id));if(socketId)io.to(socketId).emit("statusChanged");}}catch(e){if(!res.headersSent)res.status(500).json({message:"Could not post status"});else console.error("Status notification failed",e.message);}};
export const viewStatus=async(req,res)=>{try{if(!mongoose.isValidObjectId(req.params.id))return res.status(400).json({message:"Invalid status"});const filter={...await allowed(req),_id:req.params.id};const s=await Status.findOne(filter);if(!s)return res.status(404).json({message:"Status unavailable"});if(String(s.owner)!==String(req.user._id))await Status.updateOne(filter,{$addToSet:{viewers:req.user._id}});res.json({ok:true});}catch(e){res.status(500).json({message:"Could not record view"});}};
export const reactStatus=async(req,res)=>{try{const emoji=req.body.emoji;if(!mongoose.isValidObjectId(req.params.id)||!["👍","❤️","😂","😮","😢","🔥"].includes(emoji))return res.status(400).json({message:"Invalid reaction"});const filter={...await allowed(req),_id:req.params.id};const s=await Status.findOne(filter);if(!s||String(s.owner)===String(req.user._id))return res.status(404).json({message:"Status unavailable"});await Status.updateOne(filter,{$set:{["reactions."+req.user._id]:emoji},$addToSet:{viewers:req.user._id}});res.json({ok:true});}catch(e){res.status(500).json({message:"Could not react"});}};

export const statusViewers=async(req,res)=>{try{if(!mongoose.isValidObjectId(req.params.id))return res.status(400).json({message:"Invalid status"});const status=await Status.findOne({_id:req.params.id,owner:req.user._id,expiresAt:{$gt:new Date()}}).populate("viewers","fullName profilePic").lean();if(!status)return res.status(404).json({message:"Status unavailable"});res.json(status.viewers.filter(Boolean).map(v=>({...v,reaction:status.reactions?.[String(v._id)]||""})));}catch{res.status(500).json({message:"Could not load viewers"});}};
