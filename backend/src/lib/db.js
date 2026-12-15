import mongoose from "mongoose";
import {localPoolOptions,attachPoolProfile} from "./pool-profile.js";
let localProfile;
export const localPoolState=()=>localProfile?.state();
import {monitorEventLoopDelay} from "node:perf_hooks";

export const connectDB=async()=>{
  try {
    const monitoring=process.env.PERF_TIMING==="true";
    const local=process.env.TALKLY_LOCAL_TEST==="true";
    const options=local?localPoolOptions():{};
    let conn;
    if(local){
      // Register listeners before connecting to capture startup pool events.
      const client=new mongoose.mongo.MongoClient(process.env.MONGODB_URI,{...options,monitorCommands:monitoring});
      localProfile=attachPoolProfile(client);
      try{await client.connect();mongoose.connection.setClient(client);conn=mongoose;}
      catch(error){await client.close();throw error;}
      console.log("LOCAL DB POOL",options);
    }else conn=await mongoose.connect(process.env.MONGODB_URI,{monitorCommands:monitoring});
    console.log("MongoDB Connected:",conn.connection.host);
    if(!monitoring)return;
    const client=conn.connection.getClient();
    const log=(type,details)=>console.log(new Date().toISOString(),type,details);
    if(!local){
    client.on("commandSucceeded",e=>{if(e.duration>200)log("SLOW DB COMMAND",{command:e.commandName,duration:e.duration});});
    client.on("commandFailed",e=>log("DB COMMAND FAILED",{command:e.commandName,duration:e.duration}));
    client.on("connectionCheckedOut",e=>{if(e.durationMS>100)log("SLOW CONNECTION CHECKOUT",{duration:e.durationMS});});
    client.on("connectionCheckOutFailed",e=>log("CONNECTION CHECKOUT FAILED",{reason:e.reason,duration:e.durationMS}));
    client.on("connectionPoolCleared",()=>log("CONNECTION POOL CLEARED",{}));
    client.on("serverHeartbeatFailed",e=>log("HEARTBEAT FAILED",{duration:e.duration}));
    }
    const loop=monitorEventLoopDelay({resolution:10});loop.enable();
    let cpu=process.cpuUsage(),wall=process.hrtime.bigint();
    setInterval(()=>{const max=loop.max/1e6;if(max>50)log("EVENT LOOP DELAY",{max:max.toFixed(2),p99:(loop.percentile(99)/1e6).toFixed(2)});if(local){log("POOL SAMPLE",localProfile.snapshot());const now=process.hrtime.bigint(),usage=process.cpuUsage(cpu),elapsed=Number(now-wall)/1000;log("PERF SAMPLE",{cpuPercentOfOneCore:Number(((usage.user+usage.system)/elapsed*100).toFixed(1)),rssMiB:Number((process.memoryUsage.rss()/1048576).toFixed(1)),eventLoopP99Ms:Number((loop.percentile(99)/1e6).toFixed(2)),eventLoopMaxMs:Number(max.toFixed(2))});cpu=process.cpuUsage();wall=now;}loop.reset();},5000).unref();
    console.log("Performance monitoring enabled");
  } catch(error) {console.error("Error connecting to MongoDB:",error.message);throw error;}
};
