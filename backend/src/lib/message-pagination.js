import mongoose from "mongoose";

// A stable cursor uses both the timestamp and ObjectId so ties never
// cause skipped or duplicated messages between consecutive pages.
export const encodeMessageCursor = ({createdAt, _id}) =>
  Buffer.from(JSON.stringify([new Date(createdAt).toISOString(), String(_id)])).toString("base64url");

export const decodeMessageCursor = value => {
  if (typeof value !== "string" || !/^[A-Za-z0-9_-]{1,160}$/.test(value)) return null;
  try {
    const [timestamp, objectId, ...extra] = JSON.parse(Buffer.from(value, "base64url").toString("utf8"));
    if (extra.length || typeof timestamp !== "string" || typeof objectId !== "string" ||
        !/^[a-f0-9]{24}$/i.test(objectId)) return null;
    const createdAt = new Date(timestamp);
    if (!Number.isFinite(createdAt.getTime()) || createdAt.toISOString() !== timestamp) return null;
    return {createdAt, _id: new mongoose.Types.ObjectId(objectId)};
  } catch {
    return null;
  }
};
