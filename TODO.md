# TODO — Krikbuzz Live

Rules: top to bottom. Every task cites an R-id and has a check. Tick with one line of evidence.
Tags: `[oc]` free model via `opencode run`, `[me]` orchestrator, `[tool]` orchestrator with a tool.

## Sprint 1 — auth, live simulator and replay working locally, then deployed  ← current

- [x] T1 [me] (R1) Vite + Hono Worker skeleton, /api/health — check: curl returns ok
- [x] T2 [me] (R1) signup, login, JWT, roles, test users — check: curl flows
- [x] T3 [me] (R2) match script, scorer, MatchDO, /balls — check: unit tests, curl
- [x] T4 [me] (R3) /ws replay + live — check: scripts/load50.ts
- [x] T5 [tool] (R8) Playwright persistent profile — check: screenshot
- [x] T6 [me] (R3) deploy (needs new Cloudflare account + owner OK) — check: live /api/health

**Done when:** health, auth, balls and ws pass locally and on the live link.

## Later milestones
- Done 24 Dec: R4 predictions, R5 chat, R6-R7 AI, R8 UI, R9 tests and docs, R10 offline scorecard, R11 innings summary.
- Open (optional): R12 push or voice Ask, R13 own AI key box.

## Parking lot
-
