// One MatchDO per match: the only place sequence numbers are made, and the WebSocket hub.
import { DurableObject } from 'cloudflare:workers'
import { SCRIPT } from '../shared/script'
import type { Ball } from '../shared/types'
import type { Env } from './env'

const TICK_MS = 2500 // a ball at least every 3 seconds
const IDLE_MS = 10 * 60 * 1000

export class MatchDO extends DurableObject<Env> {
  private lastSeen = 0

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env)
    ctx.storage.sql.exec('CREATE TABLE IF NOT EXISTS balls (seq INTEGER PRIMARY KEY, game INTEGER, data TEXT)')
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong'))
  }

  // Every request keeps the simulator running, or restarts it after an idle pause.
  private async wake() {
    this.lastSeen = Date.now()
    if ((await this.ctx.storage.getAlarm()) === null) {
      this.bowl()
      await this.ctx.storage.setAlarm(Date.now() + TICK_MS)
    }
  }

  async alarm() {
    const watched = this.ctx.getWebSockets().length > 0 || Date.now() - this.lastSeen < IDLE_MS
    if (!watched) return // pause until someone calls wake()
    await this.ctx.storage.setAlarm(Date.now() + TICK_MS)
    this.bowl()
  }

  // Store the next ball, then send it to everyone. No await, so nothing can slip in between.
  private bowl(): Ball {
    const sql = this.ctx.storage.sql
    const last = sql.exec<{ seq: number | null }>('SELECT MAX(seq) AS seq FROM balls').one().seq ?? 0
    const seq = last + 1
    const game = Math.floor(last / SCRIPT.length) + 1
    const ball: Ball = { type: 'ball', seq, game, ...SCRIPT[last % SCRIPT.length], commentary: null, ts: Date.now() }
    sql.exec('INSERT INTO balls (seq, game, data) VALUES (?, ?, ?)', seq, game, JSON.stringify(ball))
    sql.exec('DELETE FROM balls WHERE game < ?', game - 1) // keep this game and the previous one
    this.broadcast(ball)
    return ball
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
