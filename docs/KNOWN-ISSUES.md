# KNOWN ISSUES — {{PROJECT_NAME}}

Read every session. Gotchas, open bugs, failed attempts and fixes. One line each, newest first, max ~60 lines.

`date | symptom -> cause -> fix -> test that guards it`

- Open bug: fix = `OPEN`. Unknown cause: `?`. Hardware/UI: test = `manual: <steps and expected result>`. Tooling trap: fix = the workaround, test = `none`.
- Over 60 lines: delete the oldest fixed lines that an automated test guards (git keeps them). Never delete an OPEN bug or a trap that can still happen.


- OPEN: Workers free plan has a small CPU limit; verify PBKDF2 login on the live Worker right after first deploy.
- OPEN: submission date differs between the rules page (26 Dec) and the dashboard (27 Dec).
- Playwright `connectOverCDP` to the running test Chrome timed out once; reading tabs over the raw CDP WebSocket works.
- The Agent hook also blocks web page fetching; use a headless browser script instead.

## Open (24 Dec): 50-client spread on the live link can exceed 1 s
`scripts/load50.ts` from one laptop: first-to-last client gap per ball was 4 ms with 5 clients, up to ~0.9 s with 50 in most runs, and 1.4-2.2 s in some. Locally 8 ms. Cause not found yet (DO fan-out vs this network). M3 needs < 1 s: measure from a second network, then fix.
PBKDF2 login verified on the live Worker (0.3-0.5 s).
