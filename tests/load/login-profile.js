import {sleep} from "k6";
import {count,users,stats,verifyLocal,login,loginCheck,record} from "./profile-common.js";
const mode=__ENV.MODE||"burst";
if(!["burst","gradual"].includes(mode))throw Error("MODE must be burst or gradual");
export const options={scenarios:{login:{executor:"per-vu-iterations",vus:count,iterations:1,maxDuration:"2m"}},summaryTrendStats:stats,thresholds:{"http_req_duration{name:login}":["p(95)<1000"],"http_req_failed{name:login}":["rate<0.01"],checks:["rate>0.99"],login_timing_complete:["rate==1"]}};
export function setup(){verifyLocal();}
export default function(){
 if(mode==="gradual")sleep((__VU-1)*0.2);
 const r=login(users[__VU-1]);loginCheck(r);record(r,true);
}
