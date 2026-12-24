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
- Cloudflare auth is by API token (browser `wrangler login` failed twice): owner pastes `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` into `.env`. Then `npx wrangler whoami` + read-only listing to confirm it is the new account, not Lehra Flow's.
- OK needed on: Worker `krikbuzz-live` (with its MatchDO), D1 `krikbuzz-db`, secret `JWT_SECRET`. A new account may also need a workers.dev subdomain chosen first.

## Notes
- Test browser: Chrome with `--user-data-dir=.pw-profile --remote-debugging-port=9333` (signed in to the contest site). Never click Submit.
- Extras: PWA, innings summary, voice ask (proposed instead of push). BYOK box proposed to be dropped.
