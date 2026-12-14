import bcryptjs from "bcryptjs";
import bcrypt from "bcrypt";
import {performance} from "node:perf_hooks";
const password="synthetic-benchmark-password";
const hash=await bcryptjs.hash(password,10);
for(const [name,lib] of [["bcryptjs",bcryptjs],["Native bcrypt",bcrypt]]){
 console.log("\n=== "+name+" ===");
 await lib.compare(password,hash);
 for(const concurrentUsers of [1,5,10,25,50]){
  const start=performance.now();
  const times=await Promise.all(Array.from({length:concurrentUsers},async()=>{
   const t=performance.now();
   if(!await lib.compare(password,hash))throw Error("Password check failed");
   return performance.now()-t;
  }));
  const total=performance.now()-start;
  times.sort((a,b)=>a-b);
  console.log({concurrentUsers,totalMs:total.toFixed(2),avgLatencyMs:(times.reduce((a,b)=>a+b,0)/times.length).toFixed(2),p95LatencyMs:times[Math.ceil(times.length*.95)-1].toFixed(2),maxLatencyMs:times.at(-1).toFixed(2),operationsPerSecond:(concurrentUsers*1000/total).toFixed(2)});
 }
}
