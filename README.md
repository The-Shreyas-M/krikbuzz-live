# Krikbuzz Live

Real-time cricket match centre with AI, built for AccioJob's India AI Open, Round 2 (Full Stack, Build).

**Live:** https://krikbuzz-live.shreyas-mhatre-official.workers.dev

**Stack:** TypeScript, React + Vite, one Cloudflare Worker (Hono), one Durable Object per match, D1, Workers AI.

## Run locally
```
npm install
cp .env.example .dev.vars   # set JWT_SECRET to any long random string
npm run dev                 # http://127.0.0.1:8787
```
`npm test` runs the unit tests. `npx tsx scripts/load50.ts` runs 50 WebSocket clients and a reconnect check.

## Test logins (public, demo data only)
Or tap **Try as demo fan** in the log-in box.

| Role | Email | Password |
|---|---|---|
| Fan | fan@krikbuzz.test | fanpass123 |
| Admin | admin@krikbuzz.test | adminpass123 |

## Status
| Feature | State |
|---|---|
| Signup, login, fan/admin roles | working (live) |
| Scoring, stored deliveries, `/balls?since=` | working (live) |
| WebSocket live feed with replay | working (live) |
| Live score screen, ball feed, login | working (live) |
| One-screen scoreboard UI with runs-per-over and run-race charts (Meta Astryx theme), and an animated umpire, bowler and batter that act out each ball | working (live) |
| Predictions and leaderboard | working (live) |
| Chat with rate limit and AI moderation | working (live) |
| AI commentary and "Ask the match" | working (live) |
| Architecture notes ([ARCHITECTURE.md](ARCHITECTURE.md)) | done |
| AI innings summary with 3 highlights (G2) | working (live) |
| Installable app, last score readable offline | working (live) |
| Wicket push, voice Ask, your own AI key | not built |

## AI usage
**In the product** (Workers AI, Llama 4 Scout): ball commentary, the innings summary paragraph, "Ask the match" for uncommon questions, chat moderation. AI is not used for scoring, sequence numbers, prediction points, auth or the common Ask answers or the three summary highlights. How its output is checked: [ARCHITECTURE.md](ARCHITECTURE.md).

**In building it:** Claude Code wrote the spec, server, UI and docs from my brief. A free model (opencode, big-pickle) wrote the prediction and contract tests.

**How it was checked:** unit and contract tests (22/22 locally and against the live link), a 50-client script, and screenshots at phone and desktop widths.

**AI mistakes caught:**
- Generated commentary invented shot directions and maiden overs, and misspelt a name. Fixed with stricter prompts and checks in code.
- The first number check let "forty runs" through. A test caught it.
