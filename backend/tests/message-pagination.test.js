import test from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";
import {encodeMessageCursor,decodeMessageCursor} from "../src/lib/message-pagination.js";

test("cursor round-trips the composite ordering key",()=>{
  const message={createdAt:new Date("2026-12-16T13:40:00.123Z"),_id:new mongoose.Types.ObjectId("6b1ee4c62ed1099e3406125d")};
  const decoded=decodeMessageCursor(encodeMessageCursor(message));
  assert.equal(decoded.createdAt.toISOString(),message.createdAt.toISOString());
  assert.equal(String(decoded._id),String(message._id));
});

test("rejects malformed or oversized cursors without throwing",()=>{
  for(const value of [null,42,"","!!!!","a".repeat(161),
    Buffer.from("null").toString("base64url"),
    Buffer.from(JSON.stringify(["invalid","6b1ee4c62ed1099e3406125d"])).toString("base64url"),
    Buffer.from(JSON.stringify(["2026-12-16T13:40:00.123Z","not-an-id"])).toString("base64url"),
    Buffer.from(JSON.stringify(["2026-12-16T13:40:00.123Z","6b1ee4c62ed1099e3406125d","extra"])).toString("base64url"),
  ]) assert.equal(decodeMessageCursor(value),null);
});

test("cursor breaks timestamp ties using ObjectId",()=>{
  const createdAt=new Date("2026-12-16T13:40:00.123Z");
  const ids=["6b1ee4c62ed1099e3406125c","6b1ee4c62ed1099e3406125d","6b1ee4c62ed1099e3406125e"];
  const cursor=decodeMessageCursor(encodeMessageCursor({createdAt,_id:ids[1]}));
  assert.equal(ids.filter(id=>id<String(cursor._id)).join(","),ids[0]);
});
