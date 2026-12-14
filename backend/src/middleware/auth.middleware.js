import {timed} from "../lib/timing.js";
import jwt from "jsonwebtoken";
import User from "../models/user.model.js";

const pendingLookups = new Map();
async function getAuthenticatedUser(userId) {
  const key = String(userId);
  let lookup = pendingLookups.get(key);
  if (!lookup) {
    lookup = User.findById(userId).select("-password").exec()
      .finally(()=>pendingLookups.delete(key));
    pendingLookups.set(key,lookup);
  }
  const user = await lookup;
  // Independent documents: callers may mutate and save req.user.
  return user ? User.hydrate(user.toObject(), {password:0}) : null;
}

export const protectRoute = async (req,res,next)=>{
  try {
    const token=req.cookies.jwt;
    if(!token) return res.status(401).json({message:"Unauthorized"});
    const decoded=jwt.verify(token,process.env.JWT_SECRET);
    if(!decoded?.userId) return res.status(401).json({message:"Unauthorized"});
    const user=await timed(res,"auth_db",()=>getAuthenticatedUser(decoded.userId));
    if(!user) return res.status(401).json({message:"Unauthorized"});
    req.user=user;
    next();
  } catch(error) {
    if(["JsonWebTokenError","TokenExpiredError","NotBeforeError"].includes(error.name)) return res.status(401).json({message:"Unauthorized"});
    console.error("Authentication error:",error.message);
    return res.status(500).json({message:"Internal server error"});
  }
};
