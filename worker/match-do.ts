// One MatchDO per match: the only place sequence numbers are made, and the WebSocket hub.
import { DurableObject } from 'cloudflare:workers'
import { highlights } from '../shared/facts'
import { type Bucket, endsOver, openOver, pointsFor } from '../shared/predict'
import { SCRIPT } from '../shared/script'
import type { Ball, ChatMessage, InningsSummary, Leader } from '../shared/types'
import { commentaryLine, plainLine, summaryLine } from './ai'
import type { Env } from './env'

const TICK_MS = 2500 // a ball at least every 3 seconds
const IDLE_MS = 10 * 60 * 1000
const UNATTENDED_MS = 2 * 60 * 60 * 1000 // a forgotten tab must not use up the free daily limits

export class MatchDO extends DurableObject<Env> {
  private lastSeen = 0
  private lastVisit = Date.now() // last time someone opened the page

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env)
    ctx.storage.sql.exec('CREATE TABLE IF NOT EXISTS balls (seq INTEGER PRIMARY KEY, game INTEGER, data TEXT)')
    ctx.storage.sql.exec('CREATE TABLE IF NOT EXISTS commentary (pos INTEGER PRIMARY KEY, text TEXT)')
    ctx.storage.sql.exec(
      'CREATE TABLE IF NOT EXISTS predictions (game INTEGER, innings INTEGER, over_no INTEGER, user_id TEXT, name TEXT, pick TEXT, points INTEGER, PRIMARY KEY (game, innings, over_no, user_id))',
    )
    ctx.storage.sql.exec('CREATE TABLE IF NOT EXISTS chat (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT, text TEXT, ts INTEGER)')
    ctx.storage.sql.exec('CREATE TABLE IF NOT EXISTS summaries (innings INTEGER PRIMARY KEY, text TEXT)')
    ctx.storage.sql.exec('CREATE TABLE IF NOT EXISTS ai_use (day TEXT, kind TEXT, user_id TEXT)')
    ctx.storage.sql.exec('CREATE TABLE IF NOT EXISTS attempts (key TEXT, ts INTEGER)')
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong'))
  }

  // Every request keeps the simulator running, or restarts it after an idle pause.
  private async wake() {
    this.lastSeen = Date.now()
    if ((await this.ctx.storage.getAlarm()) === null) {
      this.lastVisit = Date.now()
      this.bowl()
      await this.ctx.storage.setAlarm(Date.now() + TICK_MS)
    }
  }

  async alarm() {
    const watched = this.ctx.getWebSockets().length > 0 || Date.now() - this.lastSeen < IDLE_MS
    if (!watched) return // pause until someone calls wake()
    if (Date.now() - this.lastVisit > UNATTENDED_MS) return this.broadcast({ type: 'paused' })
    await this.ctx.storage.setAlarm(Date.now() + TICK_MS)
    this.bowl()
  }

  private bowled() {
    return this.ctx.storage.sql.exec<{ seq: number | null }>('SELECT MAX(seq) AS seq FROM balls').one().seq ?? 0
  }

  // Store the next ball, then send it to everyone. No await, so nothing can slip in between.
  private bowl(): Ball {
    const sql = this.ctx.storage.sql
    const last = this.bowled()
    const seq = last + 1
    const pos = last % SCRIPT.length
    const game = Math.floor(last / SCRIPT.length) + 1
    const cached = sql.exec<{ text: string }>('SELECT text FROM commentary WHERE pos = ?', pos).toArray()[0]?.text
    const { innings, over } = openOver(seq)
    const ball: Ball = { type: 'ball', seq, game, ...SCRIPT[pos], commentary: cached ?? null, next: { innings, over }, ts: Date.now() }
    sql.exec('INSERT INTO balls (seq, game, data) VALUES (?, ?, ?)', seq, game, JSON.stringify(ball))
    if (endsOver(seq)) this.settle(ball) // uses this over's balls, so before old games are deleted
    sql.exec('DELETE FROM balls WHERE game < ?', game - 1) // keep this game and the previous one
    this.broadcast(ball)
    if (!cached) this.ctx.waitUntil(this.comment(pos, ball)) // never holds up the feed
    return ball
  }

  // Commentary arrives after the ball. AI lines are cached: each script ball costs one AI call, ever.
  private async comment(pos: number, ball: Ball) {
    const line = await commentaryLine(this.env, ball)
    if (line) this.ctx.storage.sql.exec('INSERT OR REPLACE INTO commentary (pos, text) VALUES (?, ?)', pos, line)
    const text = line ?? plainLine(ball)
    this.ctx.storage.sql.exec("UPDATE balls SET data = json_set(data, '$.commentary', ?) WHERE seq = ?", text, ball.seq)
    this.broadcast({ type: 'commentary', seq: ball.seq, text })
  }

  // The over just finished: give points to everyone who predicted it.
  private settle({ game, innings, over }: Ball) {
    const sql = this.ctx.storage.sql
    const runs = this.ballsSince(0)
      .filter((b) => b.game === game && b.innings === innings && b.over === over)
      .reduce((sum, b) => sum + b.runsBat + b.extras, 0)
    const picks = sql
      .exec<{ user_id: string; pick: Bucket }>('SELECT user_id, pick FROM predictions WHERE game = ? AND innings = ? AND over_no = ?', game, innings, over)
      .toArray()
    for (const { user_id, pick } of picks)
      sql.exec('UPDATE predictions SET points = ? WHERE game = ? AND innings = ? AND over_no = ? AND user_id = ?', pointsFor(pick, runs), game, innings, over, user_id)
  }

  // An over is locked as soon as its first ball is bowled: only openOver() is accepted.
  async predict(user: { id: string; name: string }, innings: number, over: number, pick: Bucket) {
    await this.wake()
    const open = openOver(this.bowled())
    if (innings !== open.innings || over !== open.over)
      return { ok: false, error: `Locked. You can predict innings ${open.innings}, over ${open.over}.` }
    const added = this.ctx.storage.sql.exec(
      'INSERT OR IGNORE INTO predictions (game, innings, over_no, user_id, name, pick) VALUES (?, ?, ?, ?, ?, ?)',
      open.game, innings, over, user.id, user.name, pick,
    ).rowsWritten
    return added ? { ok: true } : { ok: false, error: 'You already predicted this over' }
  }

  async leaderboard(): Promise<Leader[]> {
    await this.wake()
    return this.ctx.storage.sql
      .exec<{ name: string; points: number; played: number }>(
        'SELECT name, COALESCE(SUM(points), 0) AS points, COUNT(points) AS played FROM predictions GROUP BY user_id ORDER BY points DESC, played ASC LIMIT 20',
      )
      .toArray()
  }

  // The last finished innings. The AI text is cached, because the demo script repeats.
  async summary(): Promise<InningsSummary | null> {
    await this.wake()
    const sql = this.ctx.storage.sql
    const all = this.ballsSince(0)
    const now = all.at(-1)!
    const done = [...all].reverse().find((b) => b.game !== now.game || b.innings !== now.innings)
    if (!done) return null
    const balls = all.filter((b) => b.game === done.game && b.innings === done.innings)
    const points = highlights(balls)
    let text = sql.exec<{ text: string }>('SELECT text FROM summaries WHERE innings = ?', done.innings).toArray()[0]?.text
    if (!text) {
      const { score } = done
      const result = `${done.battingTeam} made ${score.runs} for ${score.wickets} in ${score.overs} overs.`
      const line = await summaryLine(this.env, [result, ...points].join('\n'))
      if (line) sql.exec('INSERT OR REPLACE INTO summaries (innings, text) VALUES (?, ?)', done.innings, line)
      text = line ?? result
    }
    return { innings: done.innings, team: done.battingTeam, text, highlights: points }
  }

  // Rate limit: at most 5 tries per key in any 10 seconds.
  async allow(key: string) {
    const sql = this.ctx.storage.sql
    sql.exec('DELETE FROM attempts WHERE ts <= ?', Date.now() - 10_000)
    if (sql.exec<{ n: number }>('SELECT COUNT(*) AS n FROM attempts WHERE key = ?', key).one().n >= 5) return false
    sql.exec('INSERT INTO attempts (key, ts) VALUES (?, ?)', key, Date.now())
    return true
  }

  // Daily AI budget, per user and for everyone, so nobody can use up the free allowance.
  async spend(kind: 'ask' | 'chat', userId: string, perUser: number, total: number) {
    const sql = this.ctx.storage.sql
    const day = new Date().toISOString().slice(0, 10) // the free allowance also resets at 00:00 UTC
    sql.exec('DELETE FROM ai_use WHERE day < ?', day)
    const used = sql
      .exec<{ all: number; mine: number }>('SELECT COUNT(*) AS "all", COALESCE(SUM(user_id = ?), 0) AS mine FROM ai_use WHERE kind = ?', userId, kind)
      .one()
    if (used.mine >= perUser || used.all >= total) return false
    sql.exec('INSERT INTO ai_use (day, kind, user_id) VALUES (?, ?, ?)', day, kind, userId)
    return true
  }

  async postChat(name: string, text: string): Promise<ChatMessage> {
    await this.wake()
    const ts = Date.now()
    const { id } = this.ctx.storage.sql.exec<{ id: number }>('INSERT INTO chat (name, text, ts) VALUES (?, ?, ?) RETURNING id', name, text, ts).one()
    this.ctx.storage.sql.exec('DELETE FROM chat WHERE id <= ?', id - 200)
    this.broadcast({ type: 'chat', id, name, text, ts })
    return { id, name, text, ts }
  }

  async chatHistory(): Promise<ChatMessage[]> {
    const rows = this.ctx.storage.sql.exec<{ id: number; name: string; text: string; ts: number }>(
      'SELECT id, name, text, ts FROM chat ORDER BY id DESC LIMIT 50',
    )
    return rows.toArray().reverse()
  }

  private broadcast(message: unknown) {
    const text = JSON.stringify(message)
    for (const ws of this.ctx.getWebSockets()) {
      try {
        ws.send(text)
      } catch {
        // that socket is closing; it will replay what it missed when it reconnects
      }
    }
  }

  private ballsSince(since: number): Ball[] {
    return this.ctx.storage.sql
      .exec<{ data: string }>('SELECT data FROM balls WHERE seq > ? ORDER BY seq', since)
      .toArray()
      .map((row) => JSON.parse(row.data) as Ball)
  }

  async getBalls(since: number) {
    await this.wake()
    return this.ballsSince(since)
  }

  async simulate() {
    await this.wake()
    return this.bowl()
  }

  // WebSocket upgrade: join, then replay missed balls.
  async fetch(request: Request): Promise<Response> {
    await this.wake()
    this.lastVisit = Date.now()
    const since = new URL(request.url).searchParams.get('since')
    const { 0: client, 1: server } = new WebSocketPair()
    this.ctx.acceptWebSocket(server) // hibernatable
    // No await below: the replay is fully queued before the next live ball can be bowled.
    if (since !== null) for (const ball of this.ballsSince(Number(since) || 0)) server.send(JSON.stringify(ball))
    return new Response(null, { status: 101, webSocket: client })
  }

  webSocketClose(ws: WebSocket) {
    ws.close()
  }
}
