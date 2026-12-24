# HANDOFF — Krikbuzz Live

## CHECKPOINT 24 Dec
- DEADLINE CONFLICT: the public rules page says submit by **26 Dec 23:59 IST**; the signed-in dashboard says 27 Dec. Plan for 26 until the organisers confirm (contactus@acciojob.com).
- Scoring also covers "AI judgment": note where AI helped, where it was checked, where it was not used (README AI usage log).

## State (24 Dec)
- All mandatory features plus offline scorecard, innings summary and the one-screen cricket UI (charts, animated umpire in `src/Ground.tsx`) are live: https://krikbuzz-live.shreyas-mhatre-official.workers.dev
- 22 tests pass. D1 `krikbuzz-db` and `JWT_SECRET` exist. Redeploy with `npm run deploy`.
- Screen checks (git-ignored): `node .oc/ui.mjs <url> <outdir>`, `.oc/ground.mjs` (each ball type, local), `.oc/summary-check.mjs <url>` (offline).

## Next step
1. R9 done 24 Dec (README AI usage, ARCHITECTURE.md). Owner reads ARCHITECTURE.md before the interview.
2. R10-R11 done 24 Dec (offline scorecard, innings summary at `/api/matches/:id/summary`). Left: R12 push/voice, R13 own-key box, both optional.
- Done 24 Dec: R4 predictions, R5 chat, R6 commentary, R7 ask. Tests: `npx vitest run`; contract tests also need `LIVE_URL=<url>` (PowerShell: run from `C:`, Git Bash path casing breaks vitest).

## Blocked / waiting on owner
- Owner: try the live link on a phone, read ARCHITECTURE.md, confirm 26 vs 27 Dec, submit the form.

## Notes
- Test browser: Chrome with `--user-data-dir=.pw-profile --remote-debugging-port=9333` (signed in to the contest site). Never click Submit.
- Extras: PWA, innings summary, voice ask (proposed instead of push). BYOK box proposed to be dropped.
