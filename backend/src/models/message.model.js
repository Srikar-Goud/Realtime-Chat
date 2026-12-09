import mongoose from "mongoose";

const messageSchema = new mongoose.Schema(
  {
    senderId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    receiverId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    hiddenFor: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
    audio: { type: String },
    reactions: { type: Map, of: String, default: {} },
    deliveredAt: { type: Date, default: null },
    seenAt: { type: Date, default: null },
    text: {
      type: String,
    },
    image: {
      type: String,
    },
  },
  { timestamps: true }
);

const Message = mongoose.model("Message", messageSchema);

export default Message;