const defaults=["https://realtime-chat-nd8v.onrender.com","https://realtime-chat-1-izcu.onrender.com"];
export function allowedOrigins(){
 const extra=(process.env.ALLOWED_ORIGINS||"").split(",").map(s=>s.trim()).filter(Boolean);
 const local=process.env.NODE_ENV==="production"?[]:["http://localhost:5173"];
 return [...new Set([...defaults,...local,...extra])];
}
export function isAllowedOrigin(origin){return typeof origin==="string"&&allowedOrigins().includes(origin);}
