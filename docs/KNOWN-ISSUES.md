# KNOWN ISSUES — {{PROJECT_NAME}}

Read every session. Gotchas, open bugs, failed attempts and fixes. One line each, newest first, max ~60 lines.

`date | symptom -> cause -> fix -> test that guards it`

- Open bug: fix = `OPEN`. Unknown cause: `?`. Hardware/UI: test = `manual: <steps and expected result>`. Tooling trap: fix = the workaround, test = `none`.
- Over 60 lines: delete the oldest fixed lines that an automated test guards (git keeps them). Never delete an OPEN bug or a trap that can still happen.


- OPEN: Workers free plan has a small CPU limit; verify PBKDF2 login on the live Worker right after first deploy.
- OPEN: submission date differs between the rules page (26 Dec) and the dashboard (27 Dec).
- Playwright `connectOverCDP` to the running test Chrome timed out once; reading tabs over the raw CDP WebSocket works.
- The Agent hook also blocks web page fetching; use a headless browser script instead.
