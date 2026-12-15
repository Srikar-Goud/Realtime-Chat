import express from 'express';
import mongoose from 'mongoose';
import Call from './models/call.model.js';
import {protectRoute} from './middleware/auth.middleware.js';
import dotenv from 'dotenv';
dotenv.config();

import { connectDB, localPoolState } from './lib/db.js';
import dns from 'dns';
import path from 'path';
import cookieParser from 'cookie-parser';
import authRoutes from './routes/auth.route.js';
import adminRoutes from './routes/admin.route.js';
import groupRoutes from './routes/group.route.js';
import statusRoutes from './routes/status.route.js';
import messageRoutes from './routes/message.route.js';
import cors from 'cors';
import {isAllowedOrigin} from './lib/origins.js';
import { app, server } from './lib/socket.js';

dns.setServers(["1.1.1.1", "8.8.8.8"]);

const PORT = process.env.PORT || 5001;
const __dirname = path.resolve();

app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ limit: "10mb", extended: true }));
app.use(cookieParser());
app.use(cors({
    origin: (origin,cb)=>cb(null,!origin||isAllowedOrigin(origin)),
    credentials: true,
}));

app.get("/api/health",(req,res)=>res.status(mongoose.connection.readyState===1?200:503).json({ok:mongoose.connection.readyState===1,...(process.env.TALKLY_LOCAL_TEST==="true"&&mongoose.connection.host==="127.0.0.1"&&mongoose.connection.name==="talkly_loadtest"?{localTest:true,pool:localPoolState(),uvThreads:Number(process.env.UV_THREADPOOL_SIZE||4)}:{})}));
app.get("/api/calls",protectRoute,async(req,res)=>{try{res.json(await Call.find({$or:[{caller:req.user._id},{callee:req.user._id}]}).sort({createdAt:-1}).limit(100).populate("caller callee","fullName profilePic").lean());}catch{res.status(500).json({message:"Could not load calls"});}});
app.use("/api/auth", authRoutes);
app.use("/api/messages", messageRoutes);
app.use("/api/status", statusRoutes);
app.use("/api/groups", groupRoutes);
app.use("/api/admin", adminRoutes);

if(process.env.NODE_ENV === "production") {
    app.use(express.static(path.join(__dirname, "../frontend/dist")));
    app.get(/(.*)/, (req, res) => {
        res.sendFile(path.join(__dirname, "../frontend/dist/index.html"));
    });
}

if(process.env.TALKLY_LOCAL_TEST==="true" && process.env.MONGODB_URI!=="mongodb://127.0.0.1:27018/talkly_loadtest")throw new Error("Unsafe local test database");
connectDB().then(()=>{
    server.listen(PORT,process.env.TALKLY_LOCAL_TEST==="true"?"127.0.0.1":undefined,()=>console.log(`Server is running on port ${PORT}`));
}).catch(()=>{process.exitCode=1;});