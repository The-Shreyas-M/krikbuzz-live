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
| Predictions and leaderboard | working (live) |
| Chat with rate limit and AI moderation | working (live) |
| AI commentary and "Ask the match" | working (live) |
| ARCHITECTURE.md, offline PWA, innings summary | not built yet |

## AI usage
Built with Claude Code. The server core was written by Claude from a written spec ([docs/SPEC.md](docs/SPEC.md)) and checked with unit tests, curl and the 50-client script.
