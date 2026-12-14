import {MessageSquare} from "lucide-react";
import ConversationArt from "./ConversationArt";
export default function NoChatSelected(){
 return <div className="talkly-welcome w-full flex flex-1 flex-col items-center justify-center text-center">
  <div className="talkly-welcome-copy">
   <ConversationArt compact/>
   <h2 className="text-2xl font-bold">Welcome to Talkly!</h2>
   <p className="text-base-content/70 mt-3">Select a conversation from the sidebar to start chatting.</p>
   <button type="button" className="btn btn-outline btn-primary rounded-full mt-6" onClick={()=>window.dispatchEvent(new Event("talkly-new-chat"))}><MessageSquare size={17}/>Start a new chat</button>
  </div>
 </div>;
}
