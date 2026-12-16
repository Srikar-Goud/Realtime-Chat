import {timed} from "../lib/timing.js";
import mongoose from "mongoose";
import {encodeMessageCursor, decodeMessageCursor} from "../lib/message-pagination.js";
import User from "../models/user.model.js";
import Message from "../models/message.model.js";
import { getReceiverSocketId } from "../lib/socket.js";
import cloudinary from "../lib/cloudinary.js";
import { io } from "../lib/socket.js";


export const getUsersForSidebar = async (req, res) => {
  try {
    const loggedInUserId = req.user._id;
    
    if(req.query.active==="1"){
      const rows=await timed(res,"chat_aggregate",()=>Message.aggregate([
        {$match:{hiddenFor:{$ne:loggedInUserId},$or:[{senderId:loggedInUserId},{receiverId:loggedInUserId}]}},
        {$sort:{createdAt:-1,_id:-1}},
        {$group:{_id:{$cond:[{$eq:["$senderId",loggedInUserId]},"$receiverId","$senderId"]},lastMessageAt:{$first:"$createdAt"},lastMessage:{$first:{text:"$text",image:"$image",audio:"$audio"}},unreadCount:{$sum:{$cond:[{$and:[{$eq:["$receiverId",loggedInUserId]},{$eq:[{$ifNull:["$seenAt",null]},null]}]},1,0]}}}},
        {$lookup:{from:User.collection.name,localField:"_id",foreignField:"_id",pipeline:[{$project:{fullName:1,profilePic:1,bio:1,lastSeen:1}}],as:"peer"}},
        {$unwind:"$peer"}
      ]));
      const sets=Object.fromEntries(["pinnedChats","mutedChats","blockedUsers"].map(field=>[field,new Set((req.user[field]||[]).map(String))]));
      return res.json(rows.map(r=>({...r.peer,pinned:sets.pinnedChats.has(String(r._id)),muted:sets.mutedChats.has(String(r._id)),deleted:false,blocked:sets.blockedUsers.has(String(r._id)),lastMessageAt:r.lastMessageAt,lastMessage:{text:r.lastMessage.text||"",hasImage:!!r.lastMessage.image,hasAudio:!!r.lastMessage.audio},unreadCount:r.unreadCount})));
    }
    const unreadQuery = Message.aggregate([{$match:{receiverId:loggedInUserId,seenAt:null,hiddenFor:{$ne:loggedInUserId}}},{$group:{_id:"$senderId",count:{$sum:1}}}]);
    const recentQuery = Message.aggregate([
      {$match:{hiddenFor:{$ne:loggedInUserId},$or:[{senderId:loggedInUserId},{receiverId:loggedInUserId}]}},
      {$sort:{createdAt:-1,_id:-1}},
      {$group:{_id:{$cond:[{$eq:["$senderId",loggedInUserId]},"$receiverId","$senderId"]},lastMessageAt:{$first:"$createdAt"},lastMessage:{$first:{text:"$text",image:"$image",audio:"$audio"}}}}
    ]);
    const [unread,recent]=await Promise.all([unreadQuery,recentQuery]);
    const filter=req.query.active==="1"?{_id:{$in:recent.map(r=>r._id)}}:{_id:{$ne:loggedInUserId}};
    const filteredUsers=await User.find(filter).select("fullName profilePic bio lastSeen").lean();
    const latest=new Map(recent.map(r=>[String(r._id),r]));
    const contains=(field,id)=>(req.user[field]||[]).some(v=>String(v)===String(id));
    const counts = new Map(unread.map(r=>[String(r._id),r.count]));

    res.status(200).json(filteredUsers.map(u=>({...u,pinned:contains("pinnedChats",u._id),muted:contains("mutedChats",u._id),deleted:contains("deletedChats",u._id)&&!latest.has(String(u._id)),lastMessageAt:latest.get(String(u._id))?.lastMessageAt||null,lastMessage:latest.get(String(u._id))?.lastMessage?{text:latest.get(String(u._id)).lastMessage.text||"",hasImage:!!latest.get(String(u._id)).lastMessage.image,hasAudio:!!latest.get(String(u._id)).lastMessage.audio}:null,blocked:(req.user.blockedUsers || []).some(id=>String(id)===String(u._id)),unreadCount:counts.get(String(u._id)) || 0})));
  } catch (error) {
    console.error("Error in getUsersForSidebar: ", error.message);
    res.status(500).json({ error: "Internal server error" });
  }
};

export const getMessages = async (req, res) => {
  try {
    const { id: userToChatId } = req.params;
    const myId = req.user._id;
    if(!mongoose.isValidObjectId(userToChatId))return res.status(400).json({message:"Invalid contact"}); 

    const before = req.query.before;
    const cursor = before === undefined ? null : decodeMessageCursor(before);
    if (before !== undefined && !cursor) return res.status(400).json({message:"Invalid message cursor"});

    const PAGE_SIZE = 50;
    const conversation = {
      hiddenFor: {$ne:myId},
      $or: [
        {senderId:myId,receiverId:userToChatId},
        {senderId:userToChatId,receiverId:myId},
      ],
    };
    const filter = cursor ? {$and:[
      conversation,
      {$or:[
        {createdAt:{$lt:cursor.createdAt}},
        {createdAt:cursor.createdAt,_id:{$lt:cursor._id}},
      ]},
    ]} : conversation;

    // Fetch newest first for an efficient bounded query, then return each
    // page oldest first so the frontend can append and prepend consistently.
    const rows = await timed(res,"message_history",()=>Message.find(filter)
      .sort({createdAt:-1,_id:-1}).limit(PAGE_SIZE+1).lean());
    const hasMore = rows.length > PAGE_SIZE;
    const messages = rows.slice(0,PAGE_SIZE).reverse();
    res.status(200).json({
      messages,
      hasMore,
      nextCursor:hasMore ? encodeMessageCursor(messages[0]) : null,
    });
  } catch (error) {
    console.log("Error in getMessages controller: ", error.message);
    res.status(500).json({ error: "Internal server error" });
  }
};

export const sendMessage = async (req, res) => {
  try {
    const { text, image, audio } = req.body;
    const { id: receiverId } = req.params;
    const senderId = req.user._id;

    if (!mongoose.isValidObjectId(receiverId) || String(senderId)===receiverId) return res.status(400).json({message:"Invalid recipient"});
    const recipient = await User.findById(receiverId).select("blockedUsers");
    if (!recipient) return res.status(404).json({message:"Recipient not found"});
    if ((req.user.blockedUsers||[]).some(id=>String(id)===receiverId) || (recipient.blockedUsers||[]).some(id=>String(id)===String(senderId))) return res.status(403).json({message:"Messaging is unavailable for this contact"});
    if (!(typeof text==="string" && text.trim()) && !image && !audio) return res.status(400).json({message:"Empty message"});
    let audioUrl;
    if (audio) {
      if (typeof audio !== "string" || audio.length > 7500000) return res.status(400).json({message:"Invalid or oversized audio"});
      const match = audio.match(/^data:audio\/(webm|mp4|ogg|wav|mpeg|x-m4a)(?:;[^;,]+)*;base64,([A-Za-z0-9+/]+={0,2})$/i);
      if (!match) return res.status(400).json({message:"Unsupported audio format"});
      const audioBuffer = Buffer.from(match[2], "base64");
      if (!audioBuffer.length || audioBuffer.length > 5500000) return res.status(400).json({message:"Invalid or oversized recording"});
      const uploaded = await new Promise((resolve,reject)=>{
        const stream = cloudinary.uploader.upload_stream({resource_type:"video",folder:"talkly/voice-messages",format:"mp3"},(error,result)=>{
          if(error) return reject(error);
          if(!result?.secure_url) return reject(new Error("Audio upload returned no URL"));
          resolve(result);
        });
        stream.on("error",reject);
        stream.end(audioBuffer);
      });
      audioUrl = uploaded.secure_url;
    }
    let imageUrl;
    if (image) {
      // Upload base64 image to cloudinary
      const uploadResponse = await cloudinary.uploader.upload(image);
      imageUrl = uploadResponse.secure_url;
    }

    const newMessage = new Message({
      senderId,
      receiverId,
      text,
      image: imageUrl,
      audio: audioUrl,
    });

    await newMessage.save();
    await Promise.all([User.updateOne({_id:senderId},{$pull:{deletedChats:receiverId}}),User.updateOne({_id:receiverId},{$pull:{deletedChats:senderId}})]).catch(e=>console.error("Chat visibility update failed",e.message));

    const receiverSocketId = getReceiverSocketId(receiverId);
    if (receiverSocketId) {
      io.to(receiverSocketId).emit("newMessage", newMessage);
    }

    res.status(201).json(newMessage);
  } catch (error) {
    console.error("Error in sendMessage controller:", {name:error.name,code:error.code,httpCode:error.http_code, audioProvided:Boolean(req.body?.audio)});
    res.status(500).json({ message: req.body.audio ? "Voice message upload or save failed. Please retry." : "Could not send message" });
  }
};
export const acknowledgeMessages = async (req, res) => {
  try {
    const { ids, seen } = req.body;
    if (!Array.isArray(ids) || ids.length > 100 || ids.some(id => typeof id !== "string" || !/^[a-f0-9]{24}$/i.test(id)) || typeof seen !== "boolean") return res.status(400).json({message:"Invalid receipt"});
    const filter = { _id: { $in: ids }, receiverId: req.user._id, hiddenFor:{$ne:req.user._id} };
    const now = new Date();
    await Message.updateMany({...filter, deliveredAt: null}, {$set:{deliveredAt:now}});
    if (seen) await Message.updateMany({...filter, seenAt:null}, {$set:{seenAt:now}});
    const receipts = await Message.find(filter).select("senderId receiverId deliveredAt seenAt").lean();
    for (const receipt of receipts) {
      const socketId = getReceiverSocketId(String(receipt.senderId));
      if (socketId) io.to(socketId).emit("messageReceipt", receipt);
    }
    res.json(receipts);
  } catch (error) {
    console.error("Receipt error", error.message);
    res.status(500).json({message:"Could not acknowledge messages"});
  }
};

export const reactToMessage = async (req,res) => {
  try {
    const {id}=req.params;
    const {emoji}=req.body;
    if (!/^[a-f0-9]{24}$/i.test(id) || !["👍","❤️","😂","😮","😢","🙏","🔥",""].includes(emoji)) return res.status(400).json({message:"Invalid reaction"});
    const userId=String(req.user._id);
    const field="reactions."+userId;
    const message=await Message.findOneAndUpdate({_id:id,hiddenFor:{$ne:userId},$or:[{senderId:userId},{receiverId:userId}]},emoji?{$set:{[field]:emoji}}:{$unset:{[field]:1}},{new:true});
    if(!message) return res.status(404).json({message:"Message not found"});
    const payload={_id:message._id,reactions:message.toJSON({flattenMaps:true}).reactions};
    for(const participant of [message.senderId,message.receiverId]){
      const socketId=getReceiverSocketId(String(participant));
      if(socketId) io.to(socketId).emit("messageReaction",payload);
    }
    res.json(payload);
  } catch(error){console.error(error);res.status(500).json({message:"Reaction failed"});}
};

export const clearChat = async(req,res)=>{
  try {
    const peer=req.params.id, me=req.user._id;
    if(!mongoose.isValidObjectId(peer)) return res.status(400).json({message:"Invalid contact"});
    await Message.updateMany({$or:[{senderId:me,receiverId:peer},{senderId:peer,receiverId:me}]},{$addToSet:{hiddenFor:me}});
    res.json({ok:true});
  }catch(e){res.status(500).json({message:"Could not clear chat"});}
};
export const setBlock = async(req,res)=>{
  try {
    const peer=req.params.id, me=req.user._id;
    if(!mongoose.isValidObjectId(peer)||String(me)===peer||typeof req.body.blocked!=="boolean") return res.status(400).json({message:"Invalid contact"});
    if(!await User.exists({_id:peer})) return res.status(404).json({message:"Contact not found"});
    await User.updateOne({_id:me},req.body.blocked?{$addToSet:{blockedUsers:peer}}:{$pull:{blockedUsers:peer}});
    res.json({blocked:req.body.blocked});
  }catch(e){res.status(500).json({message:"Could not update block"});}
};
export const reportContact = async(req,res)=>{
  try {
    const peer=req.params.id;
    if(!mongoose.isValidObjectId(peer)||String(req.user._id)===peer||!await User.exists({_id:peer})) return res.status(400).json({message:"Invalid contact"});
    const reason=req.body.reason;
    if(typeof reason!=="string"||!reason.trim()||reason.length>500) return res.status(400).json({message:"Provide a reason (up to 500 characters)"});
    await User.db.collection("contactreports").insertOne({reporterId:req.user._id,reportedId:new mongoose.Types.ObjectId(peer),reason:reason.trim(),createdAt:new Date()});
    res.status(201).json({ok:true});
  }catch(e){res.status(500).json({message:"Could not submit report"});}
};

export const updateChatPreference=async(req,res)=>{
 try{
  const peer=req.params.id,me=req.user._id,{action,value}=req.body;
  if(!mongoose.isValidObjectId(peer)||String(me)===peer||!["pin","mute","delete","restore"].includes(action)||!await User.exists({_id:peer}))return res.status(400).json({message:"Invalid contact or action"});
  if(action==="delete"){
   await Message.updateMany({$or:[{senderId:me,receiverId:peer},{senderId:peer,receiverId:me}]},{$addToSet:{hiddenFor:me}});
   await User.updateOne({_id:me},{$addToSet:{deletedChats:peer},$pull:{pinnedChats:peer}});
  }else if(action==="restore"){await User.updateOne({_id:me},{$pull:{deletedChats:peer}});}
  else{
   if(typeof value!=="boolean")return res.status(400).json({message:"Invalid preference"});
   const field=action==="pin"?"pinnedChats":"mutedChats";
   await User.updateOne({_id:me},value?{$addToSet:{[field]:peer}}:{$pull:{[field]:peer}});
  }
  res.json({ok:true});
 }catch(e){console.error("Chat preference",e.message);res.status(500).json({message:"Could not update chat"});}
};
