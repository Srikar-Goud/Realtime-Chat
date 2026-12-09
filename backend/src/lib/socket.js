import { Server } from "socket.io";
import http from "http";
import express from "express";
import jwt from "jsonwebtoken";
import {isAllowedOrigin} from "./origins.js";
import {registerCalls} from "./calls.js";
import User from "../models/user.model.js";

const app = express();
const server = http.createServer(app);

const io = new Server(server, {
  allowRequest:(req,cb)=>cb(null,!req.headers.origin||isAllowedOrigin(req.headers.origin)),
  cors: {
    origin: (origin,cb)=>cb(null,!origin||isAllowedOrigin(origin)),
    credentials: true,
  },
});

export function getReceiverSocketId(userId) {
  return userSocketMap.get(userId);
}

// used to store online users
const userSocketMap = new Map(); // {userId: socketId}

io.use(async (socket, next) => {
  try {
    const cookie = (socket.handshake.headers.cookie || "").split(";").map(v => v.trim()).find(v => v.startsWith("jwt="));
    const token = cookie && decodeURIComponent(cookie.slice(4));
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    if (!await User.exists({_id:decoded.userId})) return next(new Error("Unauthorized"));
    socket.data.userId = String(decoded.userId);
    next();
  } catch { next(new Error("Unauthorized")); }
});
io.on("connection", (socket) => {
  console.log("A user connected", socket.id);

  const userId = socket.data.userId;
  if (userId) userSocketMap.set(userId, socket.id);

  registerCalls(io,socket,getReceiverSocketId);
  // io.emit() is used to send events to all the connected clients
  io.emit("getOnlineUsers", Array.from(userSocketMap.keys()));

  socket.on("disconnect", async () => {
    console.log("A user disconnected", socket.id);
    if (userSocketMap.get(userId) !== socket.id) return;
    userSocketMap.delete(userId);
    if( userId){
      await User.findByIdAndUpdate(userId, 
        {
          lastSeen : new Date(),
        }
      );
    }
    io.emit("getOnlineUsers", Array.from(userSocketMap.keys()));
  });
});

export { io, app, server };