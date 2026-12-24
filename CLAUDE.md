# Krikbuzz Live

Real-time cricket match centre with AI. **Type:** web app · **Stage:** production · **Runs:** local

## Start here
Read `docs/WORKFLOW.md`, `HANDOFF.md`, `TODO.md`, `docs/KNOWN-ISSUES.md`. `docs/SPEC.md` is the source of truth; its contract names must never change.

## Stack
TypeScript · React + Vite + Astryx · Cloudflare Worker (Hono) · Durable Object (SQLite) · D1 · Workers AI

## Commands
| Do | Command |
|---|---|
| Install | `npm install` |
| Dev | `npm run dev` (builds the client, runs `wrangler dev`) |
| Test | `npm test` |
| Deploy | `npm run deploy` (only after owner OK for new remote resources) |

## Conventions
- `worker/` server, `shared/` pure logic and types, `src/` client, `tests/`, `scripts/`
- Small commits `S<sprint>-T<task>: <what>`; commit and push with `gitcp`
- Keep code short and readable: the owner must explain every line

## Confidential
Personal project. Repo is public: project facts only, no secrets. `JWT_SECRET` lives in `.dev.vars` / `wrangler secret`.

## Cloudflare safety
Never touch existing Cloudflare resources. New resources are named `krikbuzz-*`. Ask before any remote create or change.

## Toolchain log
New tools go in `docs/TOOLCHAIN.md` and the workspace registry.
