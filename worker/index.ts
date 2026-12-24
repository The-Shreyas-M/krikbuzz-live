// HTTP routes. The same Worker also serves the built React app (see wrangler.jsonc "assets").
import { Hono } from 'hono'
import { createMiddleware } from 'hono/factory'
import { codeAnswer, factSheet } from '../shared/facts'
import { BUCKETS } from '../shared/predict'
import { TEAMS } from '../shared/script'
import { answerFromFacts, isAbusive } from './ai'
import { type App, auth, requireAdmin, requireUser } from './auth'

export { MatchDO } from './match-do'

const MATCH_IDS = ['demo']
const app = new Hono<App>()
const match = (env: App['Bindings'], id: string) => env.MATCH.get(env.MATCH.idFromName(id))

const knownMatch = createMiddleware<App>(async (c, next) => {
  if (!MATCH_IDS.includes(c.req.param('id') ?? '')) return c.json({ error: 'No such match' }, 404)
  await next()
})

app.get('/api/health', (c) => c.json({ status: 'ok' }))
app.route('/api/auth', auth)

app.get('/api/matches', (c) =>
  c.json({ matches: [{ id: 'demo', title: `${TEAMS[0]} v ${TEAMS[1]}`, teams: TEAMS, status: 'live' }] }),
)

app.get('/api/matches/:id/balls', knownMatch, async (c) => {
  const since = Number(c.req.query('since')) || 0
  return c.json({ balls: await match(c.env, c.req.param('id')).getBalls(since) })
})

app.post('/api/matches/:id/simulate', requireUser, requireAdmin, knownMatch, async (c) =>
  c.json({ ball: await match(c.env, c.req.param('id')).simulate() }),
)

// Reads a JSON body without throwing on bad input.
const bodyOf = async (req: { json: () => Promise<unknown> }) => ((await req.json().catch(() => null)) ?? {}) as Record<string, unknown>

app.post('/api/matches/:id/predictions', requireUser, knownMatch, async (c) => {
  const body = await bodyOf(c.req)
  const bucket = BUCKETS.find((b) => b === body.bucket)
  const innings = Number(body.innings)
  const over = Number(body.over)
  if (!bucket || !Number.isInteger(innings) || !Number.isInteger(over))
    return c.json({ error: 'Send innings, over and bucket "0-5", "6-10" or "11+"' }, 400)
  const result = await match(c.env, c.req.param('id')).predict(c.get('user'), innings, over, bucket)
  return result.ok ? c.json({ ok: true }, 201) : c.json({ error: result.error }, 409)
})

app.get('/api/matches/:id/leaderboard', knownMatch, async (c) =>
  c.json({ leaderboard: await match(c.env, c.req.param('id')).leaderboard() }),
)

app.get('/api/matches/:id/summary', knownMatch, async (c) =>
  c.json({ summary: await match(c.env, c.req.param('id')).summary() }),
)

app.get('/api/matches/:id/chat', knownMatch, async (c) =>
  c.json({ messages: await match(c.env, c.req.param('id')).chatHistory() }),
)

app.post('/api/matches/:id/chat', requireUser, knownMatch, async (c) => {
  const text = String((await bodyOf(c.req)).text ?? '').trim()
  if (!text || text.length > 200) return c.json({ error: 'Messages are 1 to 200 characters' }, 400)
  const room = match(c.env, c.req.param('id'))
  if (!(await room.allow(`chat:${c.get('user').id}`))) return c.json({ error: 'Slow down: 5 messages per 10 seconds' }, 429)
  const useAi = await room.spend('chat', c.get('user').id, 100, 800)
  if (await isAbusive(c.env, text, useAi)) return c.json({ error: 'Message blocked: keep it friendly' }, 422)
  return c.json({ message: await room.postChat(c.get('user').name, text) }, 201)
})

app.post('/api/matches/:id/ask', requireUser, knownMatch, async (c) => {
  const question = String((await bodyOf(c.req)).question ?? '').trim()
  if (!question || question.length > 200) return c.json({ error: 'Questions are 1 to 200 characters' }, 400)
  const room = match(c.env, c.req.param('id'))
  if (!(await room.allow(`ask:${c.get('user').id}`))) return c.json({ error: 'Slow down: 5 questions per 10 seconds' }, 429)
  const all = await room.getBalls(0)
  const balls = all.filter((b) => b.game === all.at(-1)?.game) // current game only
  const known = codeAnswer(question, balls) // free, no AI
  if (known) return c.json({ answer: known })
  if (!(await room.spend('ask', c.get('user').id, 30, 300)))
    return c.json({ error: "Today's AI questions are used up. Top scorer, score and who is winning still work." }, 429)
  return c.json({ answer: await answerFromFacts(c.env, question, factSheet(balls)) })
})

app.get('/ws', (c) => {
  const id = c.req.query('matchId') ?? ''
  if (c.req.header('Upgrade') !== 'websocket') return c.text('Expected a WebSocket', 426)
  if (!MATCH_IDS.includes(id)) return c.text('No such match', 404)
  return match(c.env, id).fetch(c.req.raw)
})

app.notFound((c) => c.json({ error: 'Not found' }, 404))

export default app
