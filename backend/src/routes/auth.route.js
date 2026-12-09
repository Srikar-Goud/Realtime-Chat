import {googleLogin,linkGoogle} from "../controllers/google.controller.js";
import express from "express";
import { checkAuth, login, logout, signup, updateProfile } from "../controllers/auth.controller.js";
import { protectRoute } from "../middleware/auth.middleware.js";

const router = express.Router();

router.post("/signup", signup);
router.post("/login", login);
router.post("/logout", logout);
const googleOrigin=(req,res,next)=>{const origin=req.get("origin");const allowed=process.env.NODE_ENV==="production"?["https://realtime-chat-nd8v.onrender.com"]:["http://localhost:5173","https://realtime-chat-nd8v.onrender.com"];if(!allowed.includes(origin)||!req.is("application/json"))return res.status(403).json({message:"Invalid origin"});next();};
router.post("/google",googleOrigin,googleLogin);
router.post("/google/link",googleOrigin,protectRoute,linkGoogle);

router.put("/update-profile", protectRoute, updateProfile);

router.get("/check", protectRoute, checkAuth);

export default router;