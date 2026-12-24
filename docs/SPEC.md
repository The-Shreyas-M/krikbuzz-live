# SPEC — Krikbuzz Live

Living document. Always the current truth; history is in `DECISIONS.md` and git.

## 1. Summary
Mobile-first live cricket match centre (AccioJob India AI Open R2, Full Stack, Build level). Many fans watch one match: sub-second score updates, lossless reconnect, AI commentary and Q&A, over predictions, chat. Submit by 26 Dec 2026 23:59 IST (rules page; the dashboard says 27 Dec, unconfirmed); live link must stay up until 31 Jan.

## 2. The 2-minute demo
Open the link in incognito, log in as the test fan, watch demo balls arrive every 2.5 s, predict the next over, chat, ask "who is the top scorer?", drop the network and reconnect with no ball missing.

## 3. Requirements

| Id | Requirement | Priority | Done when |
|---|---|---|---|
| R1 | Signup/login, Bearer token, roles fan and admin enforced on the server (M1) | Must | contract test |
| R2 | Every delivery stored with increasing seq; runs, wickets, overs (legal balls only), run rate (M2) | Must | scorer unit tests |
| R3 | WebSocket fan-out within 1 s; `since` replay in order before live balls (M3) | Must | 50-client script on live link |
| R4 | Predict the next over (0-5, 6-10, 11+); locks at over start; one per fan per over; 10 exact, 3 adjacent; live leaderboard (M4) | Must | unit + contract tests |
| R5 | Match chat; 5 messages per 10 s; AI moderation, abuse gets 422; word filter if AI is down (M5) | Must | contract test |
| R6 | One commentary line per ball from ball data only, sent after the ball (M6a) | Must | live check |
| R7 | Ask the match: facts computed in code, numbers validated, refuses the unanswerable (M6b) | Must | unit + contract tests |
| R8 | Responsive UI (Astryx), loading/empty/error states, keyboard and screen reader basics (M7) | Must | phone + desktop screenshots |
| R9 | Contract tests (local and live), unit tests, README, ARCHITECTURE.md, AI usage log | Must | files + passing run |
| R10 | Installable PWA, scorecard works offline | Should | airplane-mode check |
| R11 | AI innings summary with 3 highlights (G2) | Should | live check |
| R12 | Wicket push notifications or voice Ask | Should | live check |
| R13 | Optional bring-your-own AI key box, after R1-R9 | Later | key never stored server side |

## 4. Non-goals
- Real match data or third-party cricket APIs
- Native mobile app
- Second hub instance / Redis (G1)
- Anything that costs money

## 5. Required contract (automated tests use these exactly; never rename)
- GET /api/health → `{ "status": "ok" }`
- POST /api/auth/signup `{email,password,name}`, POST /api/auth/login `{email,password}` → `{ "token", "user" }`
- GET /api/matches
- GET /api/matches/:id/balls?since=<seq> → `{ "balls": [...] }`
- WebSocket /ws?matchId=<id>&since=<seq>; every ball is JSON with `"type":"ball"` and integer `seq`
- POST /api/matches/:id/predictions `{innings, over, bucket}`
- GET /api/matches/:id/leaderboard
- POST /api/matches/:id/chat `{text}`
- POST /api/matches/:id/ask `{question}` → `{ "answer" }`
- POST /api/matches/:id/simulate (admin only)

## 6. Architecture and stack
One Cloudflare Worker (Hono) serves `/api`, `/ws` and the built React app (same origin). One Durable Object per match is the WebSocket hub (hibernatable sockets), the only source of `seq`, and stores balls, predictions, chat and commentary in its SQLite. D1 stores users. Workers AI (no API key). PBKDF2 passwords, HS256 JWT.

Layout: `worker/` server, `shared/` pure logic and types, `src/` React, `migrations/`, `tests/`, `scripts/`.

## 7. Data and rules
- The demo match is a fixed scripted two-innings game that loops; `seq` never resets. A `game` number separates loops.
- `over` is 1-based. Fans may predict only the next over that has not started.
- Demo pauses after 10 minutes with no requests and no sockets; any request wakes it.
- Contract GETs are public; POSTs (except auth) need a token.

## 9. Constraints
Zero spend: Cloudflare free plan, new account, no card. Only secret: `JWT_SECRET`. Public repo, small commits spread across the days. The owner must be able to explain every line.

## 11. Assumptions
- "Next one" in the scoring rule means the adjacent bucket.
- Personal project.
