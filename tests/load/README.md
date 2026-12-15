# Talkly performance testing
Use a separate local MongoDB database and local backend; never point the seed or script at production.
Set NODE_ENV=development, MONGODB_URI to a disposable database, JWT_SECRET to a separate test secret, and PORT=5001. Start backend with npm run dev from backend.
Create tests/load/accounts.json locally as an array of objects with email and password for synthetic users registered in that test database. Do not commit it. Run from repository root: k6 run -e VUS=1 tests/load/talkly.js. Repeat at 5, 10, 25, 50 only if the prior stage passes; 100 is the script cap. Each run defaults to five minutes; use --duration to override. Measure p95, failures, throughput and server CPU/RAM separately. This workload covers initial login and authenticated reads, not Socket.IO concurrency, media quality or production capacity.
Calling prototype uses public STUN only, single server in-memory signaling, and authenticated participant-only call history. Test two different accounts on the same network, then different networks. TURN with short-lived credentials is required for robust connectivity; do not expose permanent TURN secrets. Background ringing, cross-instance signaling, and reconnect recovery are not implemented.

## Thread-pool comparison and release checks

Generate or extend synthetic accounts with `node tests/load/generate-accounts.cjs 100`. Register only against the isolated local test database. Set UV_THREADPOOL_SIZE before Node starts and compare 4, 6 and 8 workers with the same 100-VU, five-minute workload; use a unique output filename for each run. Keep existing thresholds and production pool defaults unchanged. Run `node bcrypt-test.js` from backend for the isolated comparison.

Before merging: run npm ci in backend and frontend and build frontend; verify old bcryptjs hashes, signup, wrong passwords, Google login/linking, missing and expired JWTs, password exclusion, voice upload/playback/reload, theme persistence, direct auth URLs, keyboard access, mobile layouts and reduced motion. Profile browser motion separately. Existing saved legacy themes remain selectable; fresh installations default to Emerald. No production thread-pool override is included.


## Authentication profiling (isolated local instance)
Start Docker container talkly-mongo-test, then from backend run `npm run dev:local`. It forces the local test URI, development mode, loopback binding, port 5001 and PERF_TIMING; default pool 6. To compare, set UV_THREADPOOL_SIZE before restarting. Regular dev and production commands retain their settings. Use a separate local JWT secret in backend .env (do not commit it).
From repo root:
- `k6 run -e VUS=10 -e MODE=burst --out json=latency-login-pool6-10-burst-r1.json tests/load/login-profile.js`
- Repeat at 25, 50 and 100 (unique filenames). Each VU logs in once; burst starts together subject to scheduler/network timing.
- `k6 run -e VUS=100 -e MODE=gradual --out json=latency-login-pool6-100-gradual-r1.json tests/load/login-profile.js` staggers starts by 200 ms, not a sustained arrival-rate test.
- `k6 run -e VUS=100 --out json=latency-read-pool6-100-r1.json tests/load/read-profile.js` logs in sequentially during setup and measures read-only scenario traffic with separate phase tags. Setup requests still appear in unfiltered global HTTP totals; use phase:read metrics. Synthetic JWTs are passed only in k6 setup data, never printed. Do not use HTTP debug logging or real accounts.
- Existing talkly.js remains the mixed workload baseline.
Login stage headers are enabled by PERF_TIMING only: login_db, login_bcrypt (includes native worker queue and completion scheduling), login_token (JWT and cookie). These are elapsed wall-clock timings, not CPU-only timings. Missing timing headers fail the login profiling threshold. Existing bcrypt cost and login response contract are unchanged. PERF SAMPLE logs every five seconds in local mode include process CPU relative to one logical core (can exceed 100%), RSS, event-loop p99/max. No credentials are logged. Compare repeat runs, not just one sample; thresholds remain 1s login p95 and 500ms read p95. 


## MongoDB connection pool experiments
The local launcher validates TALKLY_DB_MAX_POOL (default 100), TALKLY_DB_MIN_POOL (default 0), TALKLY_DB_MAX_CONNECTING (default 2). Only the isolated local server uses these overrides. Restart backend before each cold test. For each configuration, run one first burst after startup and a second burst without restarting; repeat pairs three times if practical. A cold test means first workload after process startup, not zero connections: connection initialization may already have opened sockets. Warm tests reuse the process, but report actual ready connections rather than assuming the pool is full.
Configurations (UV=6, max pool=100): baseline min=0/connect=2; A min=10/connect=2; B min=10/connect=4; C min=20/connect=4. Set environment variables in backend terminal before npm run dev:local. Example PowerShell:
```
$env:UV_THREADPOOL_SIZE="6"
$env:TALKLY_DB_MAX_POOL="100"
$env:TALKLY_DB_MIN_POOL="10"
$env:TALKLY_DB_MAX_CONNECTING="4"
npm run dev:local
```
From repository root: `k6 run -e VUS=100 -e MODE=burst -e REQUIRE_UV6=true -e EXPECT_POOL_READY=10 --out json=latency-db-B-first-r1.json tests/load/login-profile.js`. For baseline use EXPECT_POOL_READY=0; for C use 20. The readiness check waits up to approximately 60 seconds and does not issue database queries. Run the same test with unique warm filename after a consistent recovery interval. Compare actual pool readiness, login and DB p95, bcrypt, checkout p95/p99/max, creation/closure counts and event-loop delays. Pool samples are five-second interval aggregates, not per-request correlated data; samples may span multiple operations, and capped samples report dropped counts. Local logging replaces per-event slow logs. Production connection settings and normal login thresholds remain unchanged. Run `node --test tests/pool-profile.test.js` from backend for helper tests.
