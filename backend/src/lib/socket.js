import { Server } from "socket.io";
import http from "http";
import express from "express";
import User from "../models/user.model.js";

const app = express();
const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: ["http://localhost:5173"],
  },
});

export function getReceiverSocketId(userId) {
  return userSocketMap.get(userId);
}

// used to store online users
const userSocketMap = new Map(); // {userId: socketId}

io.on("connection", (socket) => {
  console.log("A user connected", socket.id);

  const userId = socket.handshake.query.userId;
  if (userId) userSocketMap.set(userId, socket.id);

  // io.emit() is used to send events to all the connected clients
  io.emit("getOnlineUsers", Array.from(userSocketMap.keys()));

  socket.on("disconnect", async () => {
    console.log("A user disconnected", socket.id);
    if( userId){
      await User.findByIdAndUpdate(userId, 
        {
          lastSeen : new Date(),
        }
      );
    }
    userSocketMap.delete(userId);
    io.emit("getOnlineUsers", Array.from(userSocketMap.keys()));
  });
});

export { io, app, server };