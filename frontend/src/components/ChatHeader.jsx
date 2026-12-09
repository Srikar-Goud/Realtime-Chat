import { ChevronLeft } from "lucide-react";
import { useAuthStore } from "../store/useAuthStore";
import { useChatStore } from "../store/useChatStore";

const ChatHeader = () => {
  const { selectedUser, setSelectedUser } = useChatStore();
  const { onlineUsers } = useAuthStore();

  return (
    <div className="p-2.5 border-b border-base-300 liquid-header">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          {/* Avatar */}
          <div className="avatar">
            <div className="size-10 rounded-full relative">
              <img src={selectedUser.profilePic || "/default-avatar.svg"} alt={selectedUser.fullName} />
            </div>
          </div>

          {/* User info */}
          <div>
            <h3 className="font-medium">{selectedUser.fullName}</h3>
            <p className="text-sm text-base-content/70">
              {onlineUsers.includes(selectedUser._id) ? "Online" : "Offline"}<br />
  Last seen: {selectedUser.lastSeen}
            </p>
          </div>
        </div>

        {/* Close button */}
        <button type="button" className="btn btn-ghost btn-circle btn-sm" aria-label="Close conversation" onClick={() => setSelectedUser(null)}>
          <ChevronLeft />
        </button>
      </div>
    </div>
  );
};
export default ChatHeader;