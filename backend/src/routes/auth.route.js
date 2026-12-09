import {googleLogin,linkGoogle} from "../controllers/google.controller.js";
import {isAllowedOrigin} from "../lib/origins.js";
import express from "express";
import { checkAuth, login, logout, signup, updateProfile } from "../controllers/auth.controller.js";
import { protectRoute } from "../middleware/auth.middleware.js";

const router = express.Router();

router.post("/signup", signup);
router.post("/login", login);
router.post("/logout", logout);
const googleOrigin=(req,res,next)=>{if(!isAllowedOrigin(req.get("origin")))return res.status(403).json({message:"Invalid origin"});if(!req.is("application/json"))return res.status(415).json({message:"Expected JSON"});next();};
router.post("/google",googleOrigin,googleLogin);
router.post("/google/link",googleOrigin,protectRoute,linkGoogle);

router.put("/update-profile", protectRoute, updateProfile);

router.get("/check", protectRoute, checkAuth);

export default router;