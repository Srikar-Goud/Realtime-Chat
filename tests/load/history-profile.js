import http from "k6/http";
import {check,sleep} from "k6";
import {Trend} from "k6/metrics";

// Intentionally no BASE_URL override: the seeded accounts and hot
// conversation must only be exercised on the isolated local server.
const base="http://127.0.0.1:5001";
const accounts=JSON.parse(open("./accounts.json"));
const peers=[
  {email:"loadtest1@example.com",id:"6b1ee4c62ed1099e3406125d"},
  {email:"loadtest2@example.com",id:"6b1ee4c62ed1099e3406125e"},
];
const vus=Number(__ENV.VUS||10);
const mode=__ENV.MODE||"first";
const depth=Number(__ENV.DEPTH||1);
if(!Number.isInteger(vus)||vus<1||vus>100)throw Error("VUS must be 1–100");
if(!["first","older","legacy"].includes(mode))throw Error("MODE must be first, older or legacy");
if(!Number.isInteger(depth)||depth<1||depth>100)throw Error("DEPTH must be 1–100");
const queryMs=new Trend("history_db_ms",true);
const bodyChars=new Trend("history_body_chars");
const pageCount=new Trend("history_messages");
export const options={
  vus,duration:"30s",setupTimeout:"3m",noCookiesReset:true,maxRedirects:0,
  summaryTrendStats:["avg","med","p(90)","p(95)","p(99)","max","count"],
  thresholds:{
    "http_req_failed{phase:history}":["rate<0.01"],
    "http_req_duration{phase:history}":["p(95)<500"],
    "checks{phase:history}":["rate>0.99"],
  },
};
function request(peer,cursor,phase){
  return http.get(base+"/api/messages/"+peer+(cursor?"?before="+encodeURIComponent(cursor):""),{
    tags:{name:"history "+mode,phase},
  });
}
function validPage(data,me,peer,boundary){
  if(!data||!Array.isArray(data.messages)||data.messages.length!==50||
    data.hasMore!==true||typeof data.nextCursor!=="string"||!data.nextCursor)return false;
  const rows=data.messages;
  const key=m=>String(m.createdAt)+":"+String(m._id);
  if(new Set(rows.map(m=>m._id)).size!==rows.length)return false;
  if(!rows.every(m=>(m.senderId===me&&m.receiverId===peer)||(m.senderId===peer&&m.receiverId===me)))return false;
  if(!rows.every((m,i)=>i===0||key(rows[i-1])<key(m)))return false;
  return !boundary||key(rows[rows.length-1])<boundary;
}
export function setup(){
  const health=http.get(base+"/api/health",{tags:{phase:"setup",name:"preflight"}});
  if(health.status!==200||health.json("localTest")!==true)throw Error("Start npm run dev:local; refusing non-test backend");
  const sessions=[];
  for(let i=0;i<2;i++){
    const me=peers[i],peer=peers[1-i];
    const account=accounts.find(a=>a.email===me.email);
    if(!account)throw Error("Missing original seeded benchmark account");
    const response=http.post(base+"/api/auth/login",JSON.stringify({email:account.email,password:account.password}),{
      headers:{"Content-Type":"application/json"},tags:{phase:"setup",name:"login"},
    });
    const token=response.cookies.jwt?.[0]?.value;
    if(response.status!==200||!token||response.json("_id")!==me.id)throw Error("Seeded account ID mismatch or login failed");
    const jar=http.cookieJar();
    jar.set(base,"jwt",token,{path:"/"});
    let cursor=null,boundary=null;
    if(mode==="older"){
      for(let p=0;p<depth;p++){
        const r=request(peer.id,cursor,"setup");
        const data=r.status===200?r.json():null;
        if(!validPage(data,me.id,peer.id,boundary))throw Error("Cannot traverse seeded conversation; confirm pagination and dataset");
        const first=data.messages[0];
        boundary=String(first.createdAt)+":"+String(first._id);
        cursor=data.nextCursor;
      }
    }
    sessions.push({token,me:me.id,peer:peer.id,cursor,boundary});
  }
  return sessions;
}
let initialized=false;
export default function(sessions){
  const s=sessions[(__VU-1)%2];
  if(!initialized){http.cookieJar().set(base,"jwt",s.token,{path:"/"});initialized=true;}
  const r=request(s.peer,s.cursor,"history");
  let data=null;
  if(r.status===200){try{data=r.json();}catch{}}
  const valid=mode==="legacy"?Array.isArray(data)&&data.length>=10000:validPage(data,s.me,s.peer,s.boundary);
  check(r,{"history returns HTTP 200":x=>x.status===200,"history response contract":()=>valid},{phase:"history"});
  if(r.status===200&&valid){
    pageCount.add(mode==="legacy"?data.length:data.messages.length);
    bodyChars.add(r.body.length);
    const timing=(r.headers["Server-Timing"]||"").match(/(?:^|,\s*)message_history;dur=([0-9.]+)/);
    if(timing)queryMs.add(Number(timing[1]));
  }
  sleep(1);
}
