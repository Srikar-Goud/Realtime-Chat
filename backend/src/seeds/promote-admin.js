import dotenv from "dotenv";
import mongoose from "mongoose";
import User from "../models/user.model.js";
dotenv.config();
const email=process.env.ADMIN_EMAIL;
if(!email||!process.env.MONGODB_URI)throw new Error("Set ADMIN_EMAIL and MONGODB_URI in your private environment");
try{
 await mongoose.connect(process.env.MONGODB_URI);
 const result=await User.updateOne({email},{$set:{role:"admin"}});
 if(!result.matchedCount)throw new Error("Register the intended account first");
 console.log("Existing account promoted to admin");
}finally{await mongoose.disconnect();}
