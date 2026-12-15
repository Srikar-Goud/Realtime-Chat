import {sleep} from "k6";
import http from "k6/http";
import {base,count,users,stats,verifyLocal,login,loginCheck,record} from "./profile-common.js";
const mode=__ENV.MODE||"burst";
if(!["burst","gradual"].includes(mode))throw Error("MODE must be burst or gradual");
export const options={scenarios:{login:{executor:"per-vu-iterations",vus:count,iterations:1,maxDuration:"2m"}},summaryTrendStats:stats,thresholds:{"http_req_duration{name:login}":["p(95)<1000"],"http_req_failed{name:login}":["rate<0.01"],checks:["rate>0.99"],login_timing_complete:["rate==1"]}};
export function setup(){
 verifyLocal();
 const expected=__ENV.EXPECT_POOL_READY;
 if(expected!==undefined&&(!/^\d+$/.test(expected)||Number(expected)>100))throw Error("Invalid EXPECT_POOL_READY");
 const target=Number(expected||0);
 for(let attempt=0;attempt<120;attempt++){
  const r=http.get(base+"/api/health",{tags:{name:"pool_preflight"}});
  if(r.status!==200||r.json("localTest")!==true)throw Error("Local health check failed");
  const state=r.json();
  if(state.uvThreads!==6&&__ENV.REQUIRE_UV6==="true")throw Error("Expected six libuv workers");
  if(!state.pool)throw Error("Pool instrumentation missing");
  if(state.pool.ready>=target){console.log("Pool before burst: "+JSON.stringify(state.pool)+"; UV workers: "+state.uvThreads);return;}
  sleep(.5);
 }
 throw Error("Pool did not reach expected readiness");
}
export default function(){
 if(mode==="gradual")sleep((__VU-1)*0.2);
 const r=login(users[__VU-1]);loginCheck(r);record(r,true);
}
