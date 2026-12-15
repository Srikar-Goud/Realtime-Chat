// Bounded, interval-local measurements; no queries or credentials are retained.
export function localPoolOptions(env=process.env){
 const integer=(name,fallback,min,max)=>{
  const raw=env[name]??String(fallback);
  if(!/^\d+$/.test(raw)||Number(raw)<min||Number(raw)>max)throw Error("Invalid "+name);
  return Number(raw);
 };
 const maxPoolSize=integer("TALKLY_DB_MAX_POOL",100,1,100);
 const minPoolSize=integer("TALKLY_DB_MIN_POOL",0,0,maxPoolSize);
 const maxConnecting=integer("TALKLY_DB_MAX_CONNECTING",2,1,Math.min(16,maxPoolSize));
 return {maxPoolSize,minPoolSize,maxConnecting};
}
export function attachPoolProfile(client){
 const limit=20000;
 let samples={},counts={};
 const open=new Set(),ready=new Set(),busy=new Set();
 const key=e=>e.address+":"+e.connectionId;
 const inc=n=>{counts[n]=(counts[n]||0)+1;};
 const record=(n,v)=>{if(!Number.isFinite(v)||v<0)return;inc(n+"Count");const a=samples[n]??(samples[n]=[]);if(a.length<limit)a.push(v);else inc(n+"Dropped");};
 client.on("connectionCreated",e=>{open.add(key(e));inc("created");});
 client.on("connectionReady",e=>{ready.add(key(e));inc("ready");record("connectMs",e.durationMS);});
 client.on("connectionClosed",e=>{open.delete(key(e));ready.delete(key(e));busy.delete(key(e));inc("closed");});
 client.on("connectionCheckOutStarted",()=>inc("checkoutStarted"));
 client.on("connectionCheckedOut",e=>{busy.add(key(e));record("checkoutMs",e.durationMS);});
 client.on("connectionCheckedIn",e=>{busy.delete(key(e));inc("checkedIn");});
 client.on("connectionCheckOutFailed",e=>{inc("checkoutFailed");record("failedCheckoutMs",e.durationMS);});
 client.on("connectionPoolCleared",()=>inc("poolCleared"));
 client.on("commandSucceeded",e=>{record("commandMs",e.duration);if(e.duration>200)inc("slowCommands");});
 client.on("commandFailed",()=>inc("commandFailed"));
 client.on("serverHeartbeatFailed",()=>inc("heartbeatFailed"));
 const state=()=>({open:open.size,ready:ready.size,busy:busy.size});
 const snapshot=()=>{
  const result={...counts,...state()};
  for(const [name,a] of Object.entries(samples)){
   a.sort((x,y)=>x-y);
   const p=q=>a[Math.max(0,Math.ceil(a.length*q)-1)];
   result[name]={samples:a.length,p50:p(.5),p95:p(.95),p99:p(.99),max:a[a.length-1]};
  }
  samples={};counts={};return result;
 };
 return {state,snapshot};
}
