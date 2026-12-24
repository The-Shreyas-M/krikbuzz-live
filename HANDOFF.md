# HANDOFF — Krikbuzz Live

## CHECKPOINT 24 Dec
- DEADLINE CONFLICT: the public rules page says submit by **26 Dec 23:59 IST**; the signed-in dashboard says 27 Dec. Plan for 26 until the organisers confirm (contactus@acciojob.com).
- Scoring also covers "AI judgment": note where AI helped, where it was checked, where it was not used (README AI usage log).

## State (24 Dec)
- Server core written: health, signup/login, roles, match script, scorer, MatchDO with replay. `npm run build` and `npx vitest run` pass (3 tests).
- Local checks passed 24 Dec: auth, roles (401/403), balls, load50 (50 clients, 8 ms spread, replay without gaps). No client UI yet.
- Live: placeholder Worker `krikbuzz-live` at https://krikbuzz-live.shreyas-mhatre-official.workers.dev (only `/api/health`). D1 and JWT_SECRET not created.

## Next step
1. Build R4 predictions, R5 chat, R6-R7 AI, R8 UI.
2. Deploy the real app once the owner OKs D1 `krikbuzz-db` and secret `JWT_SECRET`.

## Blocked / waiting on owner
- Cloudflare auth: API token in `.env`, verified 24 Dec (`wrangler whoami`). Account is empty (0 Workers; D1 and Pages lists showed nothing). No workers.dev subdomain yet: owner opens Workers & Pages in the dashboard once.
- OK needed on: D1 `krikbuzz-db`, secret `JWT_SECRET`.

## Notes
- Test browser: Chrome with `--user-data-dir=.pw-profile --remote-debugging-port=9333` (signed in to the contest site). Never click Submit.
- Extras: PWA, innings summary, voice ask (proposed instead of push). BYOK box proposed to be dropped.
