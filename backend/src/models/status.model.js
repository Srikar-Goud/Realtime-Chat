import mongoose from "mongoose";
const schema=new mongoose.Schema({
 owner:{type:mongoose.Schema.Types.ObjectId,ref:"User",required:true,index:true},
 image:{type:String,required:true},
 caption:{type:String,default:"",maxlength:300},
 expiresAt:{type:Date,required:true,index:{expires:0}},
 viewers:[{type:mongoose.Schema.Types.ObjectId,ref:"User"}],
 reactions:{type:Map,of:String,default:{}}
},{timestamps:true});
export default mongoose.model("Status",schema);
