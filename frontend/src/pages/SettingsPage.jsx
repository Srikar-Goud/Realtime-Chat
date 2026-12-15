import GoogleSignIn from "../components/GoogleSignIn";
import { THEMES } from "../constants";
import { useThemeStore } from "../store/useThemeStore";
import { Send, ChevronRight, ChevronLeft, Shield, User, Bell, Database, Users, RefreshCw, HelpCircle, Palette, LogOut, ArrowLeftRight } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useSearchParams, useNavigate, useLocation } from "react-router-dom";
import { useAuthStore } from "../store/useAuthStore";
import { axiosInstance } from "../lib/axios";
import toast from "react-hot-toast";
const sections = [["Account",User],["Privacy and Security",Shield],["Blocked Contacts",Shield],["Theme",Palette],["Accessibility",Palette],["Notifications",Bell],["Storage and Data",Database],["Invite Friends",Users],["App Updates",RefreshCw],["Help and Feedback",HelpCircle]];

const PREVIEW_MESSAGES = [
  { id: 1, content: "Hey! How's it going?", isSent: false },
  { id: 2, content: "I'm doing great! Just working on some new features.", isSent: true },
];

const SettingsPage = () => {
  const { theme, setTheme, reduceMotion, setReduceMotion } = useThemeStore();

  const [params]=useSearchParams();
  const section=sections.some(([name])=>name===params.get("section"))?params.get("section"):"";
  
  const navigate=useNavigate(),route=useLocation();
  const backToSettings=()=>route.state?.fromSettings?navigate(-1):navigate("/settings",{replace:true});
  const openSection=name=>navigate("/settings?"+new URLSearchParams({section:name}),{state:{fromSettings:true}});
  const [blocked,setBlocked]=useState([]);
  useEffect(()=>{if(section==="Blocked Contacts")axiosInstance.get("/messages/users").then(r=>setBlocked(r.data.filter(u=>u.blocked))).catch(()=>toast.error("Could not load blocked contacts"));},[section]);
  const {authUser,logout} = useAuthStore();
  const [signingOut,setSigningOut]=useState(false);
  const leave=async(switching)=>{if(signingOut)return;if(!switching&&!window.confirm("Log out of Talkly?"))return;setSigningOut(true);try{await logout();}finally{setSigningOut(false);}};
  const share = async () => {
    try {
      if (navigator.share) await navigator.share({title:"Talkly",url:location.origin});
      else { await navigator.clipboard.writeText(location.origin); toast.success("Invite link copied"); }
    } catch (e) { if (e.name !== "AbortError") toast.error("Could not share link"); }
  };
  if (!section) return <main key={section || "root"} className="glass-settings bg-base-200 talkly-settings-enter">
    <Link to="/" replace className="btn btn-ghost btn-sm"><ChevronLeft size={18}/> Chats</Link>
    <h1 className="text-3xl font-bold my-4">Settings</h1>
    {authUser && <Link to="/profile" className="glass-setting-row glass-setting-group mb-5"><img src={authUser.profilePic || "/default-avatar.svg"} className="size-14 rounded-full object-cover" alt=""/><div className="flex-1 min-w-0"><strong>{authUser.fullName}</strong><p className="text-sm opacity-60 truncate">{authUser.email}</p></div><ChevronRight size={18}/></Link>}
    <div className="glass-setting-group">{sections.map(([name,Icon])=><button key={name} className="glass-setting-row" onClick={()=>openSection(name)}><span className="p-2 rounded-xl bg-primary/10 text-primary"><Icon size={20}/></span><span className="flex-1">{name}</span><ChevronRight size={16}/></button>)}</div>
    {authUser?.role==="admin"&&<Link to="/admin" className="glass-setting-row glass-setting-group mt-6"><Shield size={20}/> Admin dashboard <ChevronRight className="ml-auto" size={18}/></Link>}
    <div className="glass-setting-group mt-6"><button disabled={signingOut} className="glass-setting-row" onClick={()=>leave(true)}><ArrowLeftRight size={20}/> Switch account <span className="ml-auto text-xs opacity-60">Sign in again</span></button><button disabled={signingOut} className="glass-setting-row text-error" onClick={()=>leave(false)}><LogOut size={20}/> Log out</button></div>
  </main>;
  if (section !== "Theme") return <main key={section} className="glass-settings bg-base-200 talkly-settings-enter">
    <button onClick={backToSettings} className="btn btn-ghost btn-sm"><ChevronLeft size={18}/> Settings</button><h1 className="text-2xl font-bold my-4">{section}</h1>
    <div className="glass-setting-group p-4 space-y-4">
    {section==="Blocked Contacts" && <>{blocked.length===0 && <p>No blocked contacts</p>}{blocked.map(u=><div key={u._id} className="flex items-center justify-between gap-2"><span>{u.fullName}</span><button className="btn btn-sm" onClick={async()=>{try{await axiosInstance.put("/messages/block/"+u._id,{blocked:false});setBlocked(list=>list.filter(x=>x._id!==u._id));}catch{toast.error("Could not unblock");}}}>Unblock</button></div>)}</>}
    {section==="Accessibility" && <><label className="flex items-center justify-between gap-4"><span><strong>Reduce motion</strong><p className="text-sm opacity-70">Disable decorative animations and glass blur on this device.</p></span><input type="checkbox" className="toggle toggle-primary" checked={reduceMotion} onChange={e=>setReduceMotion(e.target.checked)}/></label><p className="text-sm opacity-60">Your system reduced-motion preference is also respected. Story playback timing is unchanged.</p></>}
    {section==="Account" && <><div className="space-y-2"><strong>Google account</strong>{authUser?.googleLinked?<p className="text-success text-sm">Google sign-in linked</p>:<><p className="text-sm opacity-70">Link the Google account matching your Talkly email.</p><GoogleSignIn link/></>}</div><Link className="btn btn-block" to="/profile">Edit profile</Link>{authUser && <button className="btn btn-error btn-outline btn-block" onClick={()=>leave(false)}>Log out</button>}</>}
    {section==="Privacy and Security" && <><p>Sessions use authentication cookies. Read receipts are currently enabled for direct chats.</p><p className="opacity-70 text-sm">Privacy controls and end-to-end encryption are not implemented.</p></>}
    {section==="Notifications" && <><p>Browser notification permission: {typeof Notification==="undefined"?"Unsupported":Notification.permission}</p><p className="opacity-70 text-sm">Background push notifications are not implemented.</p></>}
    {section==="Storage and Data" && <><p>Chat images are uploaded to cloud storage. Message history is stored on the server.</p><p className="opacity-70 text-sm">Storage usage and data management controls are not available yet.</p></>}
    {section==="Invite Friends" && <button className="btn btn-primary btn-block" onClick={share}>Share invite link</button>}
    {section==="App Updates" && <><p>Web app updates are delivered when a new version is deployed.</p><button className="btn btn-block" onClick={()=>location.reload()}>Reload app</button></>}
    {section==="Help and Feedback" && <><p>Report bugs or suggest improvements on GitHub. Do not include private messages or passwords.</p><a className="btn btn-block" href="https://github.com/Srikar-Goud/Realtime-Chat/issues" target="_blank" rel="noreferrer">Open feedback page</a></>}
    </div>
  </main>;
  return (
    <div key="theme" className="glass-settings talkly-settings-enter">
      <button className="btn btn-ghost btn-sm mb-4" onClick={backToSettings}><ChevronLeft size={18}/> Settings</button>
      <div className="space-y-6">
        <div className="flex flex-col gap-1">
          <h2 className="text-lg font-semibold">Theme</h2>
          <p className="text-sm text-base-content/70">Choose a theme for your chat interface</p>
        </div>

        <div className="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-8 gap-2">
          {THEMES.map((t) => (
            <button
              key={t}
              className={`
                group flex flex-col items-center gap-1.5 p-2 rounded-lg transition-colors
                ${theme === t ? "bg-base-200" : "hover:bg-base-200/50"}
              `}
              onClick={() => setTheme(t)}
            >
              <div className="relative h-8 w-full rounded-md overflow-hidden" data-theme={t}>
                <div className="absolute inset-0 grid grid-cols-4 gap-px p-1">
                  <div className="rounded bg-primary"></div>
                  <div className="rounded bg-secondary"></div>
                  <div className="rounded bg-accent"></div>
                  <div className="rounded bg-neutral"></div>
                </div>
              </div>
              <span className="text-[11px] font-medium truncate w-full text-center">
                {t.charAt(0).toUpperCase() + t.slice(1)}
              </span>
            </button>
          ))}
        </div>

        {/* Preview Section */}
        <h3 className="text-lg font-semibold mb-3">Preview</h3>
        <div className="rounded-xl border border-base-300 overflow-hidden bg-base-100 shadow-lg">
          <div className="p-4 bg-base-200">
            <div className="max-w-lg mx-auto">
              {/* Mock Chat UI */}
              <div className="bg-base-100 rounded-xl shadow-sm overflow-hidden">
                {/* Chat Header */}
                <div className="px-4 py-3 border-b border-base-300 bg-base-100">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center text-primary-content font-medium">
                      J
                    </div>
                    <div>
                      <h3 className="font-medium text-sm">John Doe</h3>
                      <p className="text-xs text-base-content/70">Online</p>
                    </div>
                  </div>
                </div>

                {/* Chat Messages */}
                <div className="p-4 space-y-4 min-h-[200px] max-h-[200px] overflow-y-auto bg-base-100">
                  {PREVIEW_MESSAGES.map((message) => (
                    <div
                      key={message.id}
                      className={`flex ${message.isSent ? "justify-end" : "justify-start"}`}
                    >
                      <div
                        className={`
                          max-w-[80%] rounded-xl p-3 shadow-sm
                          ${message.isSent ? "bg-primary text-primary-content" : "bg-base-200"}
                        `}
                      >
                        <p className="text-sm">{message.content}</p>
                        <p
                          className={`
                            text-[10px] mt-1.5
                            ${message.isSent ? "text-primary-content/70" : "text-base-content/70"}
                          `}
                        >
                          12:00 PM
                        </p>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Chat Input */}
                <div className="p-4 border-t border-base-300 bg-base-100">
                  <div className="flex gap-2">
                    <input
                      type="text"
                      className="input input-bordered flex-1 text-sm h-10"
                      placeholder="Type a message..."
                      value="This is a preview"
                      readOnly
                    />
                    <button className="btn btn-primary h-10 min-h-0">
                      <Send size={18} />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
export default SettingsPage;