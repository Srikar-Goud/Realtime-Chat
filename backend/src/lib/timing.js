import {performance} from "node:perf_hooks";
export async function timed(res,name,operation){
 if(process.env.PERF_TIMING!=="true")return operation();
 const start=performance.now();
 try{return await operation();}
 finally{if(!res.headersSent)res.append("Server-Timing",name+";dur="+(performance.now()-start).toFixed(2));}
}
