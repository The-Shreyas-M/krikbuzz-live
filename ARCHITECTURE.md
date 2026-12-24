# Architecture

One Cloudflare Worker serves the React app and the API. Each match has one Durable Object that bowls the balls, stores them and holds every WebSocket.

```mermaid
flowchart LR
  B[Browser<br>React] -- "HTTP /api" --> W[Worker<br>Hono + static files]
  B -- "WebSocket /ws" --> W
  W -- users --> D1[(D1)]
  W --> M[MatchDO<br>one per match<br>SQLite + WebSocket hub]
  M -- balls, commentary --> B
  W -- moderation, Ask --> AI[Workers AI]
  M -- commentary --> AI
```

| Folder | What is in it |
|---|---|
| `worker/` | routes (`index.ts`), auth (`auth.ts`), match (`match-do.ts`), AI calls (`ai.ts`) |
| `shared/` | pure logic and types: scorer, demo script, prediction points, facts |
| `src/` | React screens and the live-feed hook (`useLiveMatch.ts`) |

## Data model

D1 (shared by all matches): `users(id, email, name, password, role)`. Passwords are PBKDF2 hashes; login returns a JWT that carries the role.

MatchDO SQLite (one database per match):

| Table | Columns | Note |
|---|---|---|
| `balls` | seq, game, data (JSON) | current and previous game |
| `predictions` | game, innings, over_no, user_id, name, pick, points | primary key allows one pick per user per over |
| `chat` | id, name, text, ts | last 200 |
| `commentary` | pos, text | cache: one accepted AI line per ball of the demo script |
| `summaries` | innings, text | cache: AI recap of a finished innings |
| `attempts` | key, ts | rate limit: 5 per 10 seconds |
| `ai_use` | day, kind, user_id | daily AI budget: Ask 30 per user and 300 in all; chat moderation 100 and 800, then the word list only |

## Offline
`public/sw.js` saves the page and its scripts (network first), and the browser keeps the current game's balls in `localStorage`. With no network the last score still opens; on reconnect it asks for everything after the last saved `seq`.

## The three questions

### How does a reconnecting fan get the missed balls?
Every ball has a `seq` that only ever goes up, made in one place (the MatchDO). The browser remembers the last `seq` it saw and reconnects with `/ws?matchId=demo&since=<seq>`. The MatchDO accepts the socket and sends everything after that number with no `await` in between. It is single-threaded, so no new ball can slip into the middle: the fan gets the missed balls in order, then live ones. The browser also ignores any `seq` it already has. `GET /api/matches/:id/balls?since=` returns the same data over HTTP.

The limit: only the current and previous game are kept. Chat has no `seq`; the browser reloads the last 50 messages.

### How do you stop the AI inventing stats?
1. Code computes the score and player figures. The model never does.
2. Common questions (top scorer, most wickets, score, run rate) are answered by code with no AI.
3. Other questions: the model sees only a fact sheet built from this game's balls. Any number in its answer that is not on the sheet turns the answer into "I can't answer that from this match's data."
4. Commentary gets only that ball's bowler, batter and result. A line that invents shot directions or delivery types, claims a wrong wicket or boundary, or names neither player is replaced by a plain template.

The limit: a real number attached to the wrong player would pass the check.

### What breaks first at 100,000 fans?
The fan-out. One MatchDO is single-threaded and writes each ball to every socket in a loop, so it cannot hold 100,000 of them. The fix is a layer of relay Durable Objects, each holding a slice of the fans; the match object sends each ball once to every relay. Next: cache `/balls`, and move chat and predictions out of the match object. The free plan's limits would run out well before that.

## Trade-offs

| Choice | Why | Cost |
|---|---|---|
| Match data in the Durable Object, only users in D1 | replay order and prediction locking need no extra locking code | no queries across matches |
| WebSockets with hibernation | sub-second updates, no polling | the client needs its own reconnect and heartbeat |
| Commentary arrives after the ball | AI never delays the score | the line appears a moment later |
| AI has a 5 s timeout and a fallback everywhere | free quota can run out | plain commentary, Ask refuses, moderation drops to the word list |
| Simulated match that pauses after 10 idle minutes, or 2 hours with no new visitor | no paid data feed, stays free | not real cricket |
| Redis (optional G1) skipped | one Durable Object already does the job | that item is not scored |
