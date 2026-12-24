# HANDOFF — Krikbuzz Live

## CHECKPOINT 24 Dec
- DEADLINE CONFLICT: the public rules page says submit by **26 Dec 23:59 IST**; the signed-in dashboard says 27 Dec. Plan for 26 until the organisers confirm (contactus@acciojob.com).
- Scoring also covers "AI judgment": note where AI helped, where it was checked, where it was not used (README AI usage log).

## State (24 Dec)
- Server core written: health, signup/login, roles, match script, scorer, MatchDO with replay. `npm run build` and `npx vitest run` pass (3 tests).
- Local checks passed 24 Dec: auth, roles (401/403), balls, load50 (50 clients, 8 ms spread, replay without gaps). No client UI yet.
- Live (deployed 24 Dec): https://krikbuzz-live.shreyas-mhatre-official.workers.dev with score screen, feed, login; D1 `krikbuzz-db` and `JWT_SECRET` created. Public repo pushed.

## Next step
1. R9 done 24 Dec (README AI usage, ARCHITECTURE.md). Owner reads ARCHITECTURE.md before the interview.
2. R10-R11 done 24 Dec (offline scorecard, innings summary at `/api/matches/:id/summary`). Left: R12 push/voice, R13 own-key box, both optional.
- Done 24 Dec: R4 predictions, R5 chat, R6 commentary, R7 ask. Tests: `npx vitest run`; contract tests also need `LIVE_URL=<url>` (PowerShell: run from `C:`, Git Bash path casing breaks vitest).

## Blocked / waiting on owner
- Cloudflare auth: API token in `.env`, verified 24 Dec (`wrangler whoami`). Account is empty (0 Workers; D1 and Pages lists showed nothing). No workers.dev subdomain yet: owner opens Workers & Pages in the dashboard once.
- Nothing. Redeploys of `krikbuzz-live` are `npm run deploy`.

## Notes
- Test browser: Chrome with `--user-data-dir=.pw-profile --remote-debugging-port=9333` (signed in to the contest site). Never click Submit.
- Extras: PWA, innings summary, voice ask (proposed instead of push). BYOK box proposed to be dropped.
