import mongoose from "mongoose";
const id=mongoose.Schema.Types.ObjectId;
const groupSchema=new mongoose.Schema({name:{type:String,required:true,maxlength:80},picture:{type:String,default:""},owner:{type:id,ref:"User",required:true},members:[{type:id,ref:"User"}]},{timestamps:true});
groupSchema.index({members:1,updatedAt:-1});
const groupMessageSchema=new mongoose.Schema({group:{type:id,ref:"Group",required:true},sender:{type:id,ref:"User",required:true},text:{type:String,required:true,maxlength:4000}},{timestamps:true});
groupMessageSchema.index({group:1,createdAt:-1});
export const Group=mongoose.model("Group",groupSchema);
export const GroupMessage=mongoose.model("GroupMessage",groupMessageSchema);