import http from "k6/http";
import {check,sleep} from "k6";
import {SharedArray} from "k6/data";
const base=__ENV.BASE_URL||"http://localhost:5001";
if(!/^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(base))throw Error("Use a local isolated test instance; public targets are disabled.");
const users=new SharedArray("accounts",()=>JSON.parse(open("./accounts.json")));
const count=Number(__ENV.VUS||1);
if(!Number.isInteger(count)||count<1||count>100||users.length<count)throw Error("Provide one synthetic account per VU (1-100)");
export const options={vus:count,duration:"30s",thresholds:{http_req_failed:[{threshold:"rate<0.01",abortOnFail:true,delayAbortEval:"10s"}],http_req_duration:["p(95)<500"],checks:["rate>0.99"]}};
let loggedIn=false;
export default function(){
 const account=users[__VU-1];
 if(!loggedIn){const r=http.post(base+"/api/auth/login",JSON.stringify({email:account.email,password:account.password}),{headers:{"Content-Type":"application/json"},tags:{name:"login"}});loggedIn=check(r,{"login succeeds":x=>x.status===200});if(!loggedIn){sleep(3);return;}}
 const responses=http.batch([["GET",base+"/api/auth/check",null,{tags:{name:"session"}}],["GET",base+"/api/messages/users?active=1",null,{tags:{name:"chat list"}}],["GET",base+"/api/status",null,{tags:{name:"status"}}]]);
 for(const r of responses)check(r,{"authenticated read succeeds":x=>x.status===200});
 sleep(2);
}
