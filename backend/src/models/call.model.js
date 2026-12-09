import mongoose from "mongoose";
const schema=new mongoose.Schema({caller:{type:mongoose.Schema.Types.ObjectId,ref:"User",required:true},callee:{type:mongoose.Schema.Types.ObjectId,ref:"User",required:true},kind:{type:String,enum:["voice","video"],required:true},status:{type:String,enum:["ringing","accepted","declined","missed","ended","failed"],default:"ringing"},acceptedAt:Date,endedAt:Date},{timestamps:true});
schema.index({caller:1,createdAt:-1});schema.index({callee:1,createdAt:-1});
export default mongoose.model("Call",schema);