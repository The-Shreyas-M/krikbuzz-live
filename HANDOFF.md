# HANDOFF — Krikbuzz Live

## CHECKPOINT 24 Dec
- DEADLINE CONFLICT: the public rules page says submit by **26 Dec 23:59 IST**; the signed-in dashboard says 27 Dec. Plan for 26 until the organisers confirm (contactus@acciojob.com).
- Scoring also covers "AI judgment": note where AI helped, where it was checked, where it was not used (README AI usage log).

## State (24 Dec)
- Server core written: health, signup/login, roles, match script, scorer, MatchDO with replay. `npm run build` and `npx vitest run` pass (3 tests).
- NOT yet run: `npm run dev`, curl checks, `scripts/load50.ts`. No client UI yet. Nothing deployed, nothing pushed.

## Next step
1. `npm run dev`, check T1-T4 with curl and `npx tsx scripts/load50.ts`, tick TODO.md.
2. Create public GitHub repo (account in .gitcp.md) and push via gitcp.
3. Deploy (needs item below), then R4 predictions, R5 chat, R6-R7 AI, R8 UI.

## Blocked / waiting on owner
- Cloudflare auth: API token in `.env`, verified 24 Dec (`wrangler whoami`). Account is empty (0 Workers; D1 and Pages lists showed nothing). No workers.dev subdomain yet: owner opens Workers & Pages in the dashboard once.
- OK needed on: Worker `krikbuzz-live` (with its MatchDO), D1 `krikbuzz-db`, secret `JWT_SECRET`. A new account may also need a workers.dev subdomain chosen first.

## Notes
- Test browser: Chrome with `--user-data-dir=.pw-profile --remote-debugging-port=9333` (signed in to the contest site). Never click Submit.
- Extras: PWA, innings summary, voice ask (proposed instead of push). BYOK box proposed to be dropped.
