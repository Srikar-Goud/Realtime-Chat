import { useEffect, useRef, useState } from "react";
import { useChatStore } from "../store/useChatStore";
import { Image, Send, X, Camera, Mic, Smile } from "lucide-react";
import toast from "react-hot-toast";

const MessageInput = () => {
  const [recording,setRecording]=useState(false);
  const [voice,setVoice]=useState(null);
  const recorder=useRef(null);
  const micStream=useRef(null);
  const recordTimer=useRef(null);
  const recordingPending=useRef(false);
  useEffect(()=>()=>{clearTimeout(recordTimer.current);if(recorder.current?.state==="recording"){recorder.current.onstop=null;recorder.current.stop();}micStream.current?.getTracks().forEach(t=>t.stop());},[]);
  const stopRecording=()=>{clearTimeout(recordTimer.current);if(recorder.current?.state==="recording")recorder.current.stop();};
  const startRecording=async()=>{
    if(recordingPending.current||recording||isSending)return;
    recordingPending.current=true;
    try{
      if(!window.MediaRecorder||!navigator.mediaDevices?.getUserMedia)throw new Error("Voice recording is not supported");
      const stream=await navigator.mediaDevices.getUserMedia({audio:true});
      if(!activeRef.current){stream.getTracks().forEach(t=>t.stop());return;}
      micStream.current=stream;
      const mimeType=["audio/webm;codecs=opus","audio/mp4","audio/ogg;codecs=opus"].find(t=>MediaRecorder.isTypeSupported(t));
      const r=new MediaRecorder(stream,mimeType?{mimeType}:undefined);recorder.current=r;
      const chunks=[];r.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};
      r.onstop=()=>{stream.getTracks().forEach(t=>t.stop());micStream.current=null;if(!activeRef.current)return;setRecording(false);const blob=new Blob(chunks,{type:r.mimeType||chunks[0]?.type||"audio/webm"});if(!blob.size){toast.error("No audio recorded");return;}if(blob.size>5500000){toast.error("Recording too large");return;}const reader=new FileReader();reader.onload=()=>{if(activeRef.current)setVoice(reader.result);};reader.readAsDataURL(blob);};
      r.start();setRecording(true);recordTimer.current=setTimeout(stopRecording,60000);
    }catch(e){micStream.current?.getTracks().forEach(t=>t.stop());toast.error(e.message||"Microphone unavailable");}finally{recordingPending.current=false;}
  };
  const [emojiOpen,setEmojiOpen]=useState(false);
  const [text, setText] = useState("");
  const [isSending, setIsSending] = useState(false);
  const sendingRef = useRef(false);
  const [imagePreview, setImagePreview] = useState(null);
  const fileInputRef = useRef(null);
  const { sendMessage } = useChatStore();
  const [cameraOpen,setCameraOpen] = useState(false);
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const activeRef = useRef(true);
  useEffect(()=>{activeRef.current=true;return ()=>{activeRef.current=false;streamRef.current?.getTracks().forEach(t=>t.stop());};},[]);
  const closeCamera = () => {streamRef.current?.getTracks().forEach(t=>t.stop());streamRef.current=null;setCameraOpen(false);};
  useEffect(()=>{if(cameraOpen && videoRef.current) videoRef.current.srcObject=streamRef.current;},[cameraOpen]);
  const openCamera = async () => {
    if(streamRef.current) return;
    try {
      if(!navigator.mediaDevices?.getUserMedia) throw new Error("Camera requires HTTPS and a supported browser");
      const stream = await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:"environment"}},audio:false});
      if(!activeRef.current || streamRef.current){stream.getTracks().forEach(t=>t.stop());return;}
      streamRef.current=stream;setCameraOpen(true);
    } catch(e){toast.error(e.message || "Camera permission denied");}
  };
  const capture = () => {
    const video=videoRef.current;
    if(!video?.videoWidth) return;
    const canvas=document.createElement("canvas");
    const scale=Math.min(1,1280/video.videoWidth);
    canvas.width=Math.round(video.videoWidth*scale);canvas.height=Math.round(video.videoHeight*scale);
    canvas.getContext("2d").drawImage(video,0,0,canvas.width,canvas.height);
    setImagePreview(canvas.toDataURL("image/jpeg",0.85));closeCamera();
  };

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast.error("Please select an image file");
      return;
    }

    const reader = new FileReader();
    reader.onloadend = () => {
      setImagePreview(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const removeImage = () => {
    setImagePreview(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (recording || sendingRef.current || (!text.trim() && !imagePreview && !voice)) return;
    sendingRef.current = true;
    setIsSending(true);

    try {
      await sendMessage({
        text: text.trim(),
        image: imagePreview,
        audio: voice,
      });

      // Clear form
      setVoice(null);
      setText("");
      setEmojiOpen(false);
      setImagePreview(null);
      if (fileInputRef.current) fileInputRef.current.value = "";
    } catch (error) {
      console.error("Failed to send message:", error);
    } finally {
      sendingRef.current = false;
      setIsSending(false);
    }
  };

  return (
    <div className="p-4 w-full liquid-composer">
      {cameraOpen && <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-label="Camera"><div className="bg-base-100 rounded-2xl p-3 w-full max-w-md"><video ref={videoRef} autoPlay playsInline muted className="w-full rounded-xl"/><div className="flex justify-between mt-3"><button type="button" className="btn" onClick={closeCamera}>Cancel</button><button type="button" className="btn btn-primary" onClick={capture}>Capture photo</button></div></div></div>}
      {imagePreview && (
        <div className="mb-3 flex items-center gap-2">
          <div className="relative">
            <img
              src={imagePreview}
              alt="Preview"
              className="w-20 h-20 object-cover rounded-lg border border-zinc-700"
            />
            <button
              onClick={removeImage}
              disabled={isSending}
              className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-base-300
              flex items-center justify-center"
              type="button"
            >
              <X className="size-3" />
            </button>
          </div>
        </div>
      )}

      {voice&&<div className="flex items-center gap-2 mb-2"><audio className="nexus-voice-player" controls src={voice}/><button type="button" className="btn btn-sm" disabled={isSending} onClick={()=>setVoice(null)}>Remove</button></div>}
      {recording&&<p className="text-error text-sm mb-2">● Recording voice message (max 60 seconds)</p>}
      {emojiOpen && <div className="nexus-emoji-picker" role="group" aria-label="Choose emoji">{["😀","😂","🥹","😍","❤️","👍","🙏","🔥","🎉","😎","😭","😮","🤔","👋","✅","💯","😊","🤣","😅","🙌","💙","✨","😴","😇"].map(emoji=><button type="button" key={emoji} disabled={isSending} onClick={()=>setText(t=>t+emoji)}>{emoji}</button>)}</div>}
      <form onSubmit={handleSendMessage} className="flex items-center gap-2">
        <div className="flex-1 min-w-0 flex gap-1">
          <button type="button" className="btn btn-circle btn-ghost" aria-label="Open camera" disabled={isSending} onClick={openCamera}><Camera size={20}/></button>
          <input
            type="text"
            className="w-full input input-bordered rounded-lg input-sm sm:input-md"
            placeholder="Type a message..."
            value={text}
            disabled={isSending}
            onChange={(e) => setText(e.target.value)}
          />
          <input
            type="file"
            accept="image/*"
            className="hidden"
            ref={fileInputRef}
            onChange={handleImageChange}
          />

          <button type="button" className="btn btn-circle btn-ghost self-center" aria-label="Emoji picker" aria-expanded={emojiOpen} disabled={isSending} onClick={()=>setEmojiOpen(v=>!v)}><Smile size={20}/></button>
          <button
            type="button"
            aria-label="Choose image"
            className={`flex btn btn-circle
                     ${imagePreview ? "text-emerald-500" : "text-zinc-400"}`}
            onClick={() => fileInputRef.current?.click()}
            disabled={isSending}
          >
            <Image size={20} />
          </button>
        </div>
        <button type="button" className={"btn btn-circle "+(recording?"btn-error":"btn-ghost")} aria-label={recording?"Stop recording":"Record voice message"} disabled={isSending} onClick={recording?stopRecording:startRecording}>{recording?"■":<Mic size={20}/>}</button>
        <button
          type="submit"
          className="btn btn-sm btn-circle btn-primary liquid-send"
          data-sending={isSending}
          aria-label={isSending ? "Sending message" : "Send message"}
          aria-busy={isSending}
          disabled={recording || isSending || (!text.trim() && !imagePreview && !voice)}
        >
          <Send size={22} />
        </button>
      </form>
    </div>
  );
};
export default MessageInput;