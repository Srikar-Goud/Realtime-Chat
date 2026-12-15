import http from "k6/http";
import {check} from "k6";
import {SharedArray} from "k6/data";
import {Trend,Rate} from "k6/metrics";
export const base=__ENV.BASE_URL||"http://127.0.0.1:5001";
if(!/^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(base))throw Error("Local targets only");
export const count=Number(__ENV.VUS||10);
export const users=new SharedArray("synthetic accounts",()=>JSON.parse(open("./accounts.json")));
if(![10,25,50,100].includes(count)||users.length<count)throw Error("VUS must be 10,25,50,100 with enough synthetic accounts");
export const stats=["avg","min","med","max","p(90)","p(95)","p(99)","count"];
const names=["login_db","login_bcrypt","login_token","auth_db","chat_aggregate","status_aggregate"];
const timings=Object.fromEntries(names.map(n=>[n,new Trend(n+"_ms",true)]));
export const loginTimingComplete=new Rate("login_timing_complete");
export function verifyLocal(){
 const r=http.get(base+"/api/health",{tags:{name:"preflight"},responseCallback:http.expectedStatuses(200)});
 if(r.status!==200||r.json("localTest")!==true)throw Error("Start the isolated server using npm run dev:local");
}
export function record(r,login=false){
 const seen=new Set();
 for(const part of (r.headers["Server-Timing"]||"").split(",")){
  const m=part.trim().match(/^([a-z_]+);dur=([0-9.]+)$/);
  if(m&&timings[m[1]]){timings[m[1]].add(Number(m[2]));seen.add(m[1]);}
 }
 if(login)loginTimingComplete.add(["login_db","login_bcrypt","login_token"].every(n=>seen.has(n)));
}
export function login(account){
 return http.post(base+"/api/auth/login",JSON.stringify({email:account.email,password:account.password}),{headers:{"Content-Type":"application/json"},tags:{name:"login"}});
}
export function loginCheck(r){return check(r,{"login succeeds":x=>x.status===200&&!!x.cookies.jwt?.[0]?.value});}
