# Talkly performance testing
Use a separate local MongoDB database and local backend; never point the seed or script at production.
Set NODE_ENV=development, MONGODB_URI to a disposable database, JWT_SECRET to a separate test secret, and PORT=5001. Start backend with npm run dev from backend.
Create tests/load/accounts.json locally as an array of objects with email and password for synthetic users registered in that test database. Do not commit it. Run from repository root: k6 run -e VUS=1 tests/load/talkly.js. Repeat at 5, 10, 25, 50 only if the prior stage passes; 100 is the script cap. Each stage is 30 seconds. Measure p95, failures, throughput and server CPU/RAM separately. This workload covers initial login and authenticated reads, not Socket.IO concurrency, media quality or production capacity.
Calling prototype uses public STUN only, single server in-memory signaling, and authenticated participant-only call history. Test two different accounts on the same network, then different networks. TURN with short-lived credentials is required for robust connectivity; do not expose permanent TURN secrets. Background ringing, cross-instance signaling, and reconnect recovery are not implemented.

## Thread-pool comparison and release checks

Generate or extend synthetic accounts with `node tests/load/generate-accounts.cjs 100`. Register only against the isolated local test database. Set UV_THREADPOOL_SIZE before Node starts and compare 4, 6 and 8 workers with the same 100-VU, five-minute workload; use a unique output filename for each run. Keep existing thresholds and production pool defaults unchanged. Run `node bcrypt-test.js` from backend for the isolated comparison.

Before merging: run npm ci in backend and frontend and build frontend; verify old bcryptjs hashes, signup, wrong passwords, Google login/linking, missing and expired JWTs, password exclusion, voice upload/playback/reload, theme persistence, direct auth URLs, keyboard access, mobile layouts and reduced motion. Profile browser motion separately. Existing saved legacy themes remain selectable; fresh installations default to Emerald. No production thread-pool override is included.
