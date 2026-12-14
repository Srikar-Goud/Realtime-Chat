import mongoose from "mongoose";
import {monitorEventLoopDelay} from "node:perf_hooks";

export const connectDB=async()=>{
  try {
    const monitoring=process.env.PERF_TIMING==="true";
    const conn=await mongoose.connect(process.env.MONGODB_URI,{monitorCommands:monitoring});
    console.log("MongoDB Connected:",conn.connection.host);
    if(!monitoring)return;
    const client=conn.connection.getClient();
    const log=(type,details)=>console.log(new Date().toISOString(),type,details);
    client.on("commandSucceeded",e=>{if(e.duration>200)log("SLOW DB COMMAND",{command:e.commandName,duration:e.duration});});
    client.on("commandFailed",e=>log("DB COMMAND FAILED",{command:e.commandName,duration:e.duration}));
    client.on("connectionCheckedOut",e=>{if(e.durationMS>100)log("SLOW CONNECTION CHECKOUT",{duration:e.durationMS});});
    client.on("connectionCheckOutFailed",e=>log("CONNECTION CHECKOUT FAILED",{reason:e.reason,duration:e.durationMS}));
    client.on("connectionPoolCleared",()=>log("CONNECTION POOL CLEARED",{}));
    client.on("serverHeartbeatFailed",e=>log("HEARTBEAT FAILED",{duration:e.duration}));
    const loop=monitorEventLoopDelay({resolution:10});loop.enable();
    setInterval(()=>{const max=loop.max/1e6;if(max>50)log("EVENT LOOP DELAY",{max:max.toFixed(2),p99:(loop.percentile(99)/1e6).toFixed(2)});loop.reset();},5000).unref();
    console.log("Performance monitoring enabled");
  } catch(error) {console.error("Error connecting to MongoDB:",error.message);throw error;}
};
