import express from "express";
import { protectRoute } from "../middleware/auth.middleware.js";
import { getMessages, getUsersForSidebar, sendMessage, acknowledgeMessages, reactToMessage, clearChat, setBlock, reportContact, updateChatPreference } from "../controllers/message.controller.js";

const router = express.Router();

router.get("/users", protectRoute, getUsersForSidebar);
router.get("/contacts", protectRoute, async(req,res,next)=>{req.queryDirectory=true;return getUsersForSidebar(req,res);});
router.get("/:id", protectRoute, getMessages);

router.put("/preference/:id",protectRoute,updateChatPreference);
router.delete("/clear/:id",protectRoute,clearChat);
router.put("/block/:id",protectRoute,setBlock);
router.post("/report/:id",protectRoute,reportContact);
router.put("/reaction/:id", protectRoute, reactToMessage);
router.post("/receipts", protectRoute, acknowledgeMessages);
router.post("/send/:id", protectRoute, sendMessage);

export default router;