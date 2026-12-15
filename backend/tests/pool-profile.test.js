import test from "node:test";
import assert from "node:assert/strict";
import {EventEmitter} from "node:events";
import {localPoolOptions,attachPoolProfile} from "../src/lib/pool-profile.js";
test("defaults and bounds",()=>{
 assert.deepEqual(localPoolOptions({}),{maxPoolSize:100,minPoolSize:0,maxConnecting:2});
 assert.throws(()=>localPoolOptions({TALKLY_DB_MIN_POOL:"101"}));
 assert.throws(()=>localPoolOptions({TALKLY_DB_MAX_CONNECTING:"0"}));
 assert.throws(()=>localPoolOptions({TALKLY_DB_MIN_POOL:"1.5"}));
});
test("pool lifecycle, percentile and interval reset",()=>{
 const client=new EventEmitter(),p=attachPoolProfile(client),e={address:"local",connectionId:1};
 client.emit("connectionCreated",e);client.emit("connectionReady",{...e,durationMS:5});
 for(let i=1;i<=100;i++)client.emit("connectionCheckedOut",{...e,durationMS:i});
 client.emit("connectionCheckedIn",e);
 const s=p.snapshot();assert.equal(s.checkoutMs.p95,95);assert.equal(s.checkoutMs.p99,99);
 assert.equal(s.checkoutMs.max,100);assert.equal(s.ready,1);assert.equal(s.busy,0);
 assert.equal(p.snapshot().checkoutMs,undefined);
 client.emit("connectionClosed",e);assert.equal(p.state().ready,0);
});
