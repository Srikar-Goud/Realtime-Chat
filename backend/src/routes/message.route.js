import express from "express";
import { protectRoute } from "../middleware/auth.middleware.js";
import { getMessages, getUsersForSidebar, sendMessage, acknowledgeMessages, reactToMessage } from "../controllers/message.controller.js";

const router = express.Router();

router.get("/users", protectRoute, getUsersForSidebar);
router.get("/:id", protectRoute, getMessages);

router.put("/reaction/:id", protectRoute, reactToMessage);
router.post("/receipts", protectRoute, acknowledgeMessages);
router.post("/send/:id", protectRoute, sendMessage);

export default router;