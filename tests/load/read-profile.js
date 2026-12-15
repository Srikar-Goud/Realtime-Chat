import http from "k6/http";
import {check,sleep} from "k6";
import {base,count,users,stats,verifyLocal,login,loginCheck,record} from "./profile-common.js";
export const options={vus:count,duration:"5m",setupTimeout:"5m",noCookiesReset:true,summaryTrendStats:stats,thresholds:{"http_req_failed{phase:read}":["rate<0.01"],"http_req_duration{phase:read}":["p(95)<500"],checks:["rate>0.99"],"http_req_duration{name:session}":["p(95)<500"],"http_req_duration{name:chat list}":["p(95)<500"],"http_req_duration{name:status}":["p(95)<500"]}};
export function setup(){
 verifyLocal();
 const tokens=[];
 for(let i=0;i<count;i++){const r=login(users[i]);if(!loginCheck(r))throw Error("Synthetic account login failed at index "+i);tokens.push(r.cookies.jwt[0].value);}
 return tokens;
}
let initialized=false;
export default function(tokens){
 if(!initialized){http.cookieJar().set(base,"jwt",tokens[__VU-1],{path:"/"});initialized=true;}
 const paths=[["/api/auth/check","session"],["/api/messages/users?active=1","chat list"],["/api/status","status"]];
 const responses=http.batch(paths.map(([path,name])=>["GET",base+path,null,{tags:{name,phase:"read"}}]));
 for(const r of responses){check(r,{"authenticated read succeeds":x=>x.status===200});record(r);}
 sleep(2);
}
