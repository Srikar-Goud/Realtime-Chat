import User from "../models/user.model.js";
import Message from "../models/message.model.js";
import { getReceiverSocketId } from "../lib/socket.js";
import cloudinary from "../lib/cloudinary.js";
import { io } from "../lib/socket.js";


export const getUsersForSidebar = async (req, res) => {
  try {
    const loggedInUserId = req.user._id;
    const filteredUsers = await User.find({ _id: { $ne: loggedInUserId } }).select("fullName profilePic bio lastSeen").lean();
    const unread = await Message.aggregate([{$match:{receiverId:loggedInUserId,seenAt:null}},{$group:{_id:"$senderId",count:{$sum:1}}}]);
    const counts = new Map(unread.map(r=>[String(r._id),r.count]));

    res.status(200).json(filteredUsers.map(u=>({...u,unreadCount:counts.get(String(u._id)) || 0})));
  } catch (error) {
    console.error("Error in getUsersForSidebar: ", error.message);
    res.status(500).json({ error: "Internal server error" });
  }
};

export const getMessages = async (req, res) => {
  try {
    const { id: userToChatId } = req.params;
    const myId = req.user._id; 

    const messages = await Message.find({
      $or: [
        { senderId: myId, receiverId: userToChatId },
        { senderId: userToChatId, receiverId: myId },
      ],
    }).sort({ createdAt: 1, _id: 1 });

    res.status(200).json(messages);
  } catch (error) {
    console.log("Error in getMessages controller: ", error.message);
    res.status(500).json({ error: "Internal server error" });
  }
};

export const sendMessage = async (req, res) => {
  try {
    const { text, image } = req.body;
    const { id: receiverId } = req.params;
    const senderId = req.user._id;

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
    });

    await newMessage.save();

    const receiverSocketId = getReceiverSocketId(receiverId);
    if (receiverSocketId) {
      io.to(receiverSocketId).emit("newMessage", newMessage);
    }

    res.status(201).json(newMessage);
  } catch (error) {
    console.log("Error in sendMessage controller: ", error.message);
    res.status(500).json({ error: "Internal server error" });
  }
};
export const acknowledgeMessages = async (req, res) => {
  try {
    const { ids, seen } = req.body;
    if (!Array.isArray(ids) || ids.length > 100 || ids.some(id => typeof id !== "string" || !/^[a-f0-9]{24}$/i.test(id)) || typeof seen !== "boolean") return res.status(400).json({message:"Invalid receipt"});
    const filter = { _id: { $in: ids }, receiverId: req.user._id };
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
    const message=await Message.findOneAndUpdate({_id:id,$or:[{senderId:userId},{receiverId:userId}]},emoji?{$set:{[field]:emoji}}:{$unset:{[field]:1}},{new:true});
    if(!message) return res.status(404).json({message:"Message not found"});
    const payload={_id:message._id,reactions:message.toJSON({flattenMaps:true}).reactions};
    for(const participant of [message.senderId,message.receiverId]){
      const socketId=getReceiverSocketId(String(participant));
      if(socketId) io.to(socketId).emit("messageReaction",payload);
    }
    res.json(payload);
  } catch(error){console.error(error);res.status(500).json({message:"Reaction failed"});}
};
