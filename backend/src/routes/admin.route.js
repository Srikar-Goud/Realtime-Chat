import express from "express";
import User from "../models/user.model.js";
import {Group} from "../models/group.model.js";
import {protectRoute} from "../middleware/auth.middleware.js";
const router=express.Router();
router.use(protectRoute,(req,res,next)=>req.user.role==="admin"?next():res.status(403).json({message:"Admin access required"}));
router.get("/overview",async(req,res)=>{try{
 const [users,groups,reports]=await Promise.all([User.find().select("fullName email role createdAt").sort({createdAt:-1}).limit(200).lean(),Group.find().select("name picture owner members createdAt").limit(200).lean(),User.db.collection("contactreports").find().sort({createdAt:-1}).limit(100).toArray()]);
 res.json({users,groups,reports});
}catch(e){console.error(e);res.status(500).json({message:"Could not load admin dashboard"});}});
export default router;