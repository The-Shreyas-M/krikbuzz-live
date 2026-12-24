import type { MatchDO } from './match-do'

export interface Env {
  DB: D1Database
  MATCH: DurableObjectNamespace<MatchDO>
  JWT_SECRET: string
}
